import { useEffect, useRef, useState } from 'preact/hooks';
import {
  formatTime,
  getAudioStore,
  getSharedAudioContext,
  loadAudioBuffer,
} from '../lib/audioStore';
import { getPeaksForUrlOrId } from '../data/peaks';

interface Props {
  title: string;
  caption?: string;
  sketchUrl: string;
  finalUrl: string;
  sketchPeaks?: number[];
  finalPeaks?: number[];
}

const XFADE_SEC = 0.08; // 80ms equal-power crossfade
const FADE_IN_SEC = 0.08;
const FADE_OUT_SEC = 0.1;
const WAVE_W = 320;
const WAVE_H = 38;

function makeEqualPowerCurve(from: number, to: number, steps = 32): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(new ArrayBuffer(steps * 4));
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const angle = (from === 0 ? t : 1 - t) * (Math.PI / 2);
    curve[i] = to === 0 && from === 0 ? 0 : Math.sin(angle);
  }
  return curve;
}

export default function ABToggle({
  title,
  caption = 'Flip mid-bar at the exact timestamp — 80ms equal-power crossfade.',
  sketchUrl,
  finalUrl,
  sketchPeaks,
  finalPeaks,
}: Props) {
  const store = getAudioStore();
  const [mode, setMode] = useState<'sketch' | 'final'>('sketch');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const buffersRef = useRef<{ sketch: AudioBuffer; final: AudioBuffer } | null>(null);
  const nodesRef = useRef<{
    sketchSrc: AudioBufferSourceNode;
    finalSrc: AudioBufferSourceNode;
    sketchGain: GainNode;
    finalGain: GainNode;
    masterGain: GainNode;
  } | null>(null);
  const startedAtRef = useRef(0);
  const offsetRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const playingRef = useRef(false);
  const modeRef = useRef<'sketch' | 'final'>('sketch');
  const waveRef = useRef<HTMLDivElement | null>(null);

  const peaks =
    mode === 'sketch'
      ? sketchPeaks ?? getPeaksForUrlOrId(undefined, sketchUrl)
      : finalPeaks ?? getPeaksForUrlOrId(undefined, finalUrl);

  function stopLoop() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }

  function startLoop() {
    stopLoop();
    const tick = () => {
      if (!playingRef.current || !buffersRef.current) return;
      const ctx = getSharedAudioContext();
      const dur = Math.min(buffersRef.current.sketch.duration, buffersRef.current.final.duration);
      const elapsed = offsetRef.current + (ctx.currentTime - startedAtRef.current);
      if (elapsed >= dur) {
        playingRef.current = false;
        offsetRef.current = 0;
        setIsPlaying(false);
        setCurrentTime(0);
        stopLoop();
        return;
      }
      setCurrentTime(elapsed);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }

  function fadeOutStop(fadeSec = FADE_OUT_SEC): Promise<void> {
    stopLoop();
    return new Promise((resolve) => {
      const nodes = nodesRef.current;
      if (!nodes) {
        playingRef.current = false;
        resolve();
        return;
      }
      const ctx = getSharedAudioContext();
      const now = ctx.currentTime;
      if (playingRef.current && buffersRef.current) {
        const dur = Math.min(buffersRef.current.sketch.duration, buffersRef.current.final.duration);
        offsetRef.current = Math.min(dur, offsetRef.current + (now - startedAtRef.current));
      }
      playingRef.current = false;
      nodes.masterGain.gain.cancelScheduledValues(now);
      nodes.masterGain.gain.setValueAtTime(nodes.masterGain.gain.value, now);
      nodes.masterGain.gain.linearRampToValueAtTime(0, now + fadeSec);
      nodesRef.current = null;

      window.setTimeout(() => {
        try {
          nodes.sketchSrc.stop();
          nodes.finalSrc.stop();
          nodes.sketchSrc.disconnect();
          nodes.finalSrc.disconnect();
          nodes.masterGain.disconnect();
        } catch {
          // already stopped
        }
        resolve();
      }, Math.ceil(fadeSec * 1000) + 12);
    });
  }

  function startSynced(offsetSec: number, fadeSec = FADE_IN_SEC) {
    const bufs = buffersRef.current;
    if (!bufs) return;
    const ctx = getSharedAudioContext();
    if (ctx.state === 'suspended') void ctx.resume();

    const masterGain = ctx.createGain();
    const sketchGain = ctx.createGain();
    const finalGain = ctx.createGain();
    const sketchSrc = ctx.createBufferSource();
    const finalSrc = ctx.createBufferSource();

    sketchSrc.buffer = bufs.sketch;
    finalSrc.buffer = bufs.final;

    sketchSrc.connect(sketchGain).connect(masterGain);
    finalSrc.connect(finalGain).connect(masterGain);
    masterGain.connect(ctx.destination);

    const dur = Math.min(bufs.sketch.duration, bufs.final.duration);
    const clamped = Math.max(0, Math.min(Math.max(0, dur - 0.05), offsetSec));
    const startAt = ctx.currentTime + 0.01;

    sketchGain.gain.setValueAtTime(modeRef.current === 'sketch' ? 1 : 0, startAt);
    finalGain.gain.setValueAtTime(modeRef.current === 'final' ? 1 : 0, startAt);
    masterGain.gain.setValueAtTime(0, startAt);
    masterGain.gain.linearRampToValueAtTime(0.92, startAt + fadeSec);

    sketchSrc.start(startAt, clamped);
    finalSrc.start(startAt, clamped);

    nodesRef.current = { sketchSrc, finalSrc, sketchGain, finalGain, masterGain };
    startedAtRef.current = startAt;
    offsetRef.current = clamped;
    playingRef.current = true;
    setIsPlaying(true);
    setDuration(dur);
    setCurrentTime(clamped);
    startLoop();
  }

  async function togglePlay() {
    setError(null);
    if (playingRef.current) {
      await fadeOutStop(FADE_OUT_SEC);
      setIsPlaying(false);
      return;
    }

    store.pauseOthers(`ab-${title}`);

    if (!buffersRef.current) {
      setIsLoading(true);
      try {
        const ctx = getSharedAudioContext();
        if (ctx.state === 'suspended') void ctx.resume();
        const [sketch, final] = await Promise.all([
          loadAudioBuffer(ctx, sketchUrl),
          loadAudioBuffer(ctx, finalUrl),
        ]);
        buffersRef.current = { sketch, final };
        setDuration(Math.min(sketch.duration, final.duration));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load A/B pair');
        setIsLoading(false);
        return;
      }
      setIsLoading(false);
    }

    const dur = Math.min(buffersRef.current.sketch.duration, buffersRef.current.final.duration);
    startSynced(offsetRef.current >= dur - 0.08 ? 0 : offsetRef.current, FADE_IN_SEC);
  }

  function flipMode(next: 'sketch' | 'final') {
    if (modeRef.current === next) return;
    modeRef.current = next;
    setMode(next);

    const nodes = nodesRef.current;
    if (!nodes || !playingRef.current) return;

    const ctx = getSharedAudioContext();
    const now = ctx.currentTime;
    const toFinal = next === 'final';
    nodes.sketchGain.gain.cancelScheduledValues(now);
    nodes.finalGain.gain.cancelScheduledValues(now);
    nodes.sketchGain.gain.setValueCurveAtTime(
      makeEqualPowerCurve(toFinal ? 1 : 0, toFinal ? 0 : 1),
      now,
      XFADE_SEC
    );
    nodes.finalGain.gain.setValueCurveAtTime(
      makeEqualPowerCurve(toFinal ? 0 : 1, toFinal ? 1 : 0),
      now,
      XFADE_SEC
    );
  }

  async function seekToRatio(ratio: number) {
    const bufs = buffersRef.current;
    if (!bufs) return;
    const dur = Math.min(bufs.sketch.duration, bufs.final.duration);
    const target = Math.max(0, Math.min(dur, ratio * dur));
    if (playingRef.current) {
      await fadeOutStop(0.04);
      startSynced(target, 0.06);
    } else {
      offsetRef.current = target;
      setCurrentTime(target);
    }
  }

  useEffect(() => {
    const onPauseOthers = (e: Event) => {
      const id = (e as CustomEvent<{ sourceId?: string }>).detail?.sourceId;
      if (id !== `ab-${title}` && playingRef.current) {
        void fadeOutStop(FADE_OUT_SEC).then(() => setIsPlaying(false));
      }
    };
    window.addEventListener('meend:pause-others', onPauseOthers);
    return () => {
      window.removeEventListener('meend:pause-others', onPauseOthers);
      void fadeOutStop(0.04);
    };
  }, [title]);

  const progress = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;
  const cursorX = progress * WAVE_W;
  const barStep = WAVE_W / peaks.length;

  return (
    <div className="craft-module" data-mode={mode}>
      <div className="craft-head">
        <div className="craft-title-group">
          <h3 className="craft-title">{title}</h3>
          <p className="craft-caption">{error ?? caption}</p>
        </div>

        <div className="craft-controls">
          <div className="ab-switcher" role="group" aria-label={`Compare ${title} sketch and final`}>
            <button
              type="button"
              className="ab-option"
              aria-pressed={mode === 'sketch'}
              onClick={() => flipMode('sketch')}
            >
              Sketch
            </button>
            <span className="mono ab-sep" aria-hidden="true">\</span>
            <button
              type="button"
              className="ab-option"
              aria-pressed={mode === 'final'}
              onClick={() => flipMode('final')}
            >
              Final
            </button>
          </div>

          <button
            type="button"
            className="mono craft-play-btn"
            data-playing={isPlaying ? 'true' : 'false'}
            onClick={() => void togglePlay()}
          >
            {isLoading ? 'Loading…' : isPlaying ? 'Pause' : 'Play A/B'}
          </button>
        </div>
      </div>

      <div className="craft-wave-row">
        <div
          ref={waveRef}
          className="craft-wave"
          role="slider"
          tabIndex={0}
          aria-label={`Scrub ${title}`}
          aria-valuemin={0}
          aria-valuemax={Math.round(duration || 10)}
          aria-valuenow={Math.round(currentTime)}
          onPointerDown={(e) => {
            if (!waveRef.current) return;
            const rect = waveRef.current.getBoundingClientRect();
            void seekToRatio(((e as unknown as PointerEvent).clientX - rect.left) / Math.max(1, rect.width));
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') { e.preventDefault(); void seekToRatio(progress + 0.05); }
            if (e.key === 'ArrowLeft') { e.preventDefault(); void seekToRatio(progress - 0.05); }
          }}
        >
          <svg viewBox={`0 0 ${WAVE_W} ${WAVE_H}`} preserveAspectRatio="none" aria-hidden="true">
            {peaks.map((peak, i) => {
              const x = i * barStep + barStep * 0.22;
              const bw = Math.max(1.2, barStep * 0.56);
              const bh = Math.max(3, peak * (WAVE_H - 6));
              const y = (WAVE_H - bh) * 0.5;
              const played = (i + 0.5) / peaks.length <= progress;
              return (
                <rect
                  key={i}
                  x={x.toFixed(2)}
                  y={y.toFixed(2)}
                  width={bw.toFixed(2)}
                  height={bh.toFixed(2)}
                  rx="0.6"
                  className={played ? 'craft-bar-played' : 'craft-bar-unplayed'}
                />
              );
            })}
            <line
              className="craft-cursor"
              x1={cursorX.toFixed(2)}
              y1="0"
              x2={cursorX.toFixed(2)}
              y2={WAVE_H}
            />
          </svg>
        </div>
        <span className="mono craft-status">
          {formatTime(currentTime)} / {formatTime(duration || 10)}
        </span>
      </div>
    </div>
  );
}
