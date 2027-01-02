import { useEffect, useRef, useState } from 'preact/hooks';
import {
  formatTime,
  getAudioStore,
  getSharedAudioContext,
  loadAudioBuffer,
  type AudioState,
  type AudioTrackPayload,
} from '../../lib/audioStore';
import { getPeaksForUrlOrId } from '../../data/peaks';
import { withBase } from '../../lib/url';

const FADE_IN_SEC = 0.08;
const FADE_OUT_SEC = 0.1;
const WAVE_W = 320;
const WAVE_H = 38;

const ORIGIN_DISPLAY: Record<string, string> = {
  reel: 'Studio Reel',
  catalog: 'Catalog',
  study: 'Study',
  wip: 'WIP',
};

export default function AudioRail() {
  const store = getAudioStore();
  const [state, setState] = useState<AudioState>(() => store.getState());

  const gainRef = useRef<GainNode | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const bufferRef = useRef<AudioBuffer | null>(null);
  const startedAtCtxRef = useRef(0);
  const offsetRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const waveRef = useRef<HTMLDivElement | null>(null);
  const isPlayingRef = useRef(false);
  const isDraggingRef = useRef(false);
  const activeUrlRef = useRef<string | null>(null);
  const tokenRef = useRef(0);

  function stopProgressLoop() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }

  function startProgressLoop() {
    stopProgressLoop();
    const tick = () => {
      if (!isPlayingRef.current || !bufferRef.current) return;
      if (isDraggingRef.current) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      const ctx = getSharedAudioContext();
      const elapsed = offsetRef.current + (ctx.currentTime - startedAtCtxRef.current);
      const dur = bufferRef.current.duration;
      if (elapsed >= dur) {
        isPlayingRef.current = false;
        offsetRef.current = 0;
        store.setState({ isPlaying: false, currentTime: 0 });
        stopProgressLoop();
        return;
      }
      store.setState({ currentTime: elapsed });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }

  function ensureGainNode(ctx: AudioContext): GainNode {
    if (!gainRef.current) {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, ctx.currentTime);
      g.connect(ctx.destination);
      gainRef.current = g;
    }
    return gainRef.current;
  }

  function fadeOutAndStop(fadeSec = FADE_OUT_SEC): Promise<void> {
    stopProgressLoop();
    return new Promise((resolve) => {
      const src = sourceRef.current;
      const gain = gainRef.current;
      if (!src || !gain) {
        isPlayingRef.current = false;
        resolve();
        return;
      }
      const ctx = getSharedAudioContext();
      const now = ctx.currentTime;
      if (isPlayingRef.current) {
        offsetRef.current = Math.min(
          bufferRef.current?.duration ?? 0,
          offsetRef.current + (now - startedAtCtxRef.current)
        );
      }
      isPlayingRef.current = false;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0, now + fadeSec);
      sourceRef.current = null;
      window.setTimeout(() => {
        try {
          src.onended = null;
          src.stop();
          src.disconnect();
        } catch {
          // already stopped
        }
        resolve();
      }, Math.ceil(fadeSec * 1000) + 12);
    });
  }

  function startFromOffset(offsetSec: number, fadeSec = FADE_IN_SEC) {
    const buf = bufferRef.current;
    if (!buf) return;
    const ctx = getSharedAudioContext();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const gain = ensureGainNode(ctx);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(gain);

    const clampedOffset = Math.max(0, Math.min(Math.max(0, buf.duration - 0.05), offsetSec));
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.92, now + fadeSec);

    startedAtCtxRef.current = now;
    offsetRef.current = clampedOffset;
    sourceRef.current = src;
    isPlayingRef.current = true;
    src.start(now, clampedOffset);

    store.setState({ isPlaying: true, isLoading: false, currentTime: clampedOffset, duration: buf.duration, error: null });
    startProgressLoop();
  }

  async function playPayload(payload: AudioTrackPayload) {
    const myToken = ++tokenRef.current;
    store.pauseOthers('audio-rail');

    const resolvedPeaks =
      payload.peaks && payload.peaks.length > 0
        ? payload.peaks
        : getPeaksForUrlOrId(payload.id, payload.audioUrl);

    // Same track already loaded -> toggle play/pause cleanly
    if (activeUrlRef.current === payload.audioUrl && bufferRef.current) {
      if (isPlayingRef.current) {
        await fadeOutAndStop(FADE_OUT_SEC);
        store.setState({ isPlaying: false });
      } else {
        startFromOffset(offsetRef.current >= bufferRef.current.duration - 0.08 ? 0 : offsetRef.current, FADE_IN_SEC);
      }
      return;
    }

    store.setState({
      isVisible: true,
      isLoading: true,
      error: null,
      trackId: payload.id,
      title: payload.title,
      subtitle: payload.subtitle ?? '',
      originTag: payload.originTag ?? '',
      audioUrl: payload.audioUrl,
      peaks: resolvedPeaks,
      currentTime: 0,
    });

    await fadeOutAndStop(FADE_OUT_SEC);
    if (myToken !== tokenRef.current) return;

    try {
      const ctx = getSharedAudioContext();
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const buf = await loadAudioBuffer(ctx, payload.audioUrl);
      if (myToken !== tokenRef.current) return;
      activeUrlRef.current = payload.audioUrl;
      bufferRef.current = buf;
      offsetRef.current = 0;
      startFromOffset(0, FADE_IN_SEC);
    } catch (err) {
      if (myToken !== tokenRef.current) return;
      store.setState({
        isPlaying: false,
        isLoading: false,
        error: err instanceof Error ? err.message : 'Unable to load audio',
      });
    }
  }

  async function togglePlay() {
    if (!bufferRef.current) {
      const current = store.getState();
      if (current.audioUrl && current.trackId) {
        await playPayload({
          id: current.trackId,
          title: current.title,
          subtitle: current.subtitle,
          originTag: (current.originTag as AudioTrackPayload['originTag']) || undefined,
          audioUrl: current.audioUrl,
          peaks: current.peaks,
        });
      }
      return;
    }
    if (isPlayingRef.current) {
      await fadeOutAndStop(FADE_OUT_SEC);
      store.setState({ isPlaying: false });
    } else {
      store.pauseOthers('audio-rail');
      const restartAt = offsetRef.current >= bufferRef.current.duration - 0.08 ? 0 : offsetRef.current;
      startFromOffset(restartAt, FADE_IN_SEC);
    }
  }

  async function seekToRatio(ratio: number) {
    const buf = bufferRef.current;
    if (!buf) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    const targetSec = clamped * buf.duration;
    if (isPlayingRef.current) {
      await fadeOutAndStop(0.04);
      startFromOffset(targetSec, 0.06);
    } else {
      offsetRef.current = targetSec;
      store.setState({ currentTime: targetSec });
    }
  }

  async function dismissRail() {
    await fadeOutAndStop(FADE_OUT_SEC);
    store.setState({ isPlaying: false, isVisible: false });
  }

  useEffect(() => {
    const unsub = store.subscribe((next) => {
      setState(next);
      document.documentElement.dataset.audioOpen = next.isVisible ? 'true' : 'false';
    });

    const onPlayReel = () => {
      void playPayload({
        id: 'reel',
        title: 'Meend Studio Reel',
        subtitle: 'Sampler · 2026',
        originTag: 'reel',
        audioUrl: withBase('/media/test-audio/reel.wav'),
        peaks: getPeaksForUrlOrId('reel'),
      });
    };

    const onPlayTrack = (event: Event) => {
      const detail = (event as CustomEvent<AudioTrackPayload>).detail;
      if (!detail?.audioUrl) return;
      void playPayload(detail);
    };

    const onPauseOthers = (event: Event) => {
      const sourceId = (event as CustomEvent<{ sourceId?: string }>).detail?.sourceId;
      if (sourceId !== 'audio-rail' && isPlayingRef.current) {
        void fadeOutAndStop(FADE_OUT_SEC).then(() => store.setState({ isPlaying: false }));
      }
    };

    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (store.getState().isVisible && !target?.closest('details[open]')) {
        void dismissRail();
      }
    };

    window.addEventListener('meend:play-reel', onPlayReel);
    window.addEventListener('meend:play-track', onPlayTrack);
    window.addEventListener('meend:pause-others', onPauseOthers);
    window.addEventListener('keydown', onEscape);

    return () => {
      unsub();
      window.removeEventListener('meend:play-reel', onPlayReel);
      window.removeEventListener('meend:play-track', onPlayTrack);
      window.removeEventListener('meend:pause-others', onPauseOthers);
      window.removeEventListener('keydown', onEscape);
      stopProgressLoop();
    };
  }, []);

  if (!state.isVisible) {
    return null;
  }

  const peaks = state.peaks.length > 0 ? state.peaks : getPeaksForUrlOrId('reel');
  const progress = state.duration > 0 ? Math.max(0, Math.min(1, state.currentTime / state.duration)) : 0;
  const cursorX = progress * WAVE_W;
  const barStep = WAVE_W / peaks.length;
  const originLabel = ORIGIN_DISPLAY[state.originTag] ?? state.originTag;
  const subtitleText = [state.subtitle, originLabel].filter(Boolean).join(' · ');

  // Bhatkhande-style meend arc spanning the active played range below the bars
  const arcPath =
    cursorX > 6
      ? `M 0 ${WAVE_H - 2} Q ${(cursorX * 0.5).toFixed(1)} ${WAVE_H + 3.5} ${cursorX.toFixed(1)} ${WAVE_H - 2}`
      : '';

  function ratioFromPointer(event: PointerEvent): number {
    if (!waveRef.current) return 0;
    const rect = waveRef.current.getBoundingClientRect();
    return Math.max(0, Math.min(1, (event.clientX - rect.left) / Math.max(1, rect.width)));
  }

  function handlePointerDown(event: PointerEvent) {
    if (isDraggingRef.current) return;
    isDraggingRef.current = true;
    const target = event.currentTarget as HTMLElement | null;
    try {
      target?.setPointerCapture(event.pointerId);
    } catch {
      // ignore if unsupported
    }
    const ratio = ratioFromPointer(event);
    store.setState({ currentTime: ratio * (bufferRef.current?.duration ?? state.duration) });
  }

  function handlePointerMove(event: PointerEvent) {
    if (!isDraggingRef.current) return;
    const ratio = ratioFromPointer(event);
    store.setState({ currentTime: ratio * (bufferRef.current?.duration ?? state.duration) });
  }

  function handlePointerUp(event: PointerEvent) {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    const target = event.currentTarget as HTMLElement | null;
    try {
      target?.releasePointerCapture(event.pointerId);
    } catch {
      // ignore
    }
    void seekToRatio(ratioFromPointer(event));
  }

  function handleKeyScrub(event: KeyboardEvent) {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      void seekToRatio(progress + 0.05);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      void seekToRatio(progress - 0.05);
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      void togglePlay();
    }
  }

  return (
    <aside
      className="audio-rail"
      aria-label="Studio audio player"
      data-playing={state.isPlaying ? 'true' : 'false'}
    >
      <div className="meend-container audio-rail-inner">
        <button
          type="button"
          className="audio-play-btn"
          data-playing={state.isPlaying ? 'true' : 'false'}
          onClick={() => void togglePlay()}
          aria-label={state.isPlaying ? `Pause ${state.title}` : `Play ${state.title}`}
        >
          {state.isPlaying ? (
            <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
              <rect x="2" y="1.5" width="2.6" height="9" fill="currentColor" />
              <rect x="7.4" y="1.5" width="2.6" height="9" fill="currentColor" />
            </svg>
          ) : (
            <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
              <path d="M 2.5 1.2 L 10.6 6 L 2.5 10.8 Z" fill="currentColor" />
            </svg>
          )}
        </button>

        <div className="audio-meta">
          <span className="audio-title">{state.title}</span>
          {state.error ? (
            <span className="audio-subtitle audio-error">{state.error}</span>
          ) : (
            <span className="audio-subtitle">
              {state.isLoading ? 'Loading audio…' : subtitleText}
            </span>
          )}
        </div>

        <div
          ref={waveRef}
          className="audio-wave-wrap"
          role="slider"
          tabIndex={0}
          aria-label={`Seek ${state.title}`}
          aria-valuemin={0}
          aria-valuemax={Math.round(state.duration)}
          aria-valuenow={Math.round(state.currentTime)}
          aria-valuetext={`${formatTime(state.currentTime)} of ${formatTime(state.duration)}`}
          onPointerDown={(e) => handlePointerDown(e as unknown as PointerEvent)}
          onPointerMove={(e) => handlePointerMove(e as unknown as PointerEvent)}
          onPointerUp={(e) => handlePointerUp(e as unknown as PointerEvent)}
          onPointerCancel={(e) => handlePointerUp(e as unknown as PointerEvent)}
          onKeyDown={(e) => handleKeyScrub(e as unknown as KeyboardEvent)}
        >
          <svg
            className="audio-wave-svg"
            viewBox={`0 0 ${WAVE_W} ${WAVE_H + 4}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {peaks.map((peak, i) => {
              const x = i * barStep + barStep * 0.22;
              const bw = Math.max(1.1, barStep * 0.56);
              const bh = Math.max(3, peak * (WAVE_H - 9));
              const y = (WAVE_H - 4 - bh) * 0.5 + 1;
              const played = (i + 0.5) / peaks.length <= progress;
              return (
                <rect
                  key={i}
                  x={x.toFixed(2)}
                  y={y.toFixed(2)}
                  width={bw.toFixed(2)}
                  height={bh.toFixed(2)}
                  rx="0.6"
                  className={played ? 'audio-bar-played' : 'audio-bar-unplayed'}
                />
              );
            })}
            {arcPath && <path className="audio-arc-indicator" d={arcPath} />}
            <line
              className="audio-cursor"
              x1={cursorX.toFixed(2)}
              y1="0"
              x2={cursorX.toFixed(2)}
              y2={WAVE_H - 3}
            />
          </svg>
        </div>

        <span className="mono audio-time">
          {formatTime(state.currentTime)} / {formatTime(state.duration)}
        </span>

        <button
          type="button"
          className="audio-close-btn"
          onClick={() => void dismissRail()}
          aria-label="Close audio player"
        >
          <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
            <path d="M 2 2 L 10 10 M 10 2 L 2 10" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
          </svg>
        </button>
      </div>
    </aside>
  );
}
