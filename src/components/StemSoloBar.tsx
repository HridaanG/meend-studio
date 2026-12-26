import { useEffect, useRef, useState } from 'preact/hooks';
import {
  formatTime,
  getAudioStore,
  getSharedAudioContext,
  loadAudioBuffer,
} from '../lib/audioStore';

export interface StemItem {
  label: string;
  clip: string;
}

interface Props {
  title: string;
  caption?: string;
  stems: StemItem[];
}

const RAMP_SEC = 0.05; // 50ms clickless mute/solo ramp
const FADE_IN_SEC = 0.08;
const FADE_OUT_SEC = 0.1;

export default function StemSoloBar({
  title,
  caption = 'Solo any layer or mute individually — all 4 stems stay sample-locked.',
  stems,
}: Props) {
  const store = getAudioStore();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [soloIndex, setSoloIndex] = useState<number | null>(null);
  const [muted, setMuted] = useState<boolean[]>(() => stems.map(() => false));
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const buffersRef = useRef<AudioBuffer[] | null>(null);
  const nodesRef = useRef<{
    sources: AudioBufferSourceNode[];
    gains: GainNode[];
    masterGain: GainNode;
  } | null>(null);
  const startedAtRef = useRef(0);
  const offsetRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const playingRef = useRef(false);

  function computeTargetGain(index: number, nextSolo: number | null, nextMuted: boolean[]): number {
    if (nextSolo !== null) return index === nextSolo ? 0.85 : 0;
    return nextMuted[index] ? 0 : 0.56;
  }

  function applyGains(nextSolo: number | null, nextMuted: boolean[]) {
    const nodes = nodesRef.current;
    if (!nodes) return;
    const ctx = getSharedAudioContext();
    const now = ctx.currentTime;
    nodes.gains.forEach((g, idx) => {
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(g.gain.value, now);
      g.gain.linearRampToValueAtTime(computeTargetGain(idx, nextSolo, nextMuted), now + RAMP_SEC);
    });
  }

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
      const dur = Math.min(...buffersRef.current.map((b) => b.duration));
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
        const dur = Math.min(...buffersRef.current.map((b) => b.duration));
        offsetRef.current = Math.min(dur, offsetRef.current + (now - startedAtRef.current));
      }
      playingRef.current = false;
      nodes.masterGain.gain.cancelScheduledValues(now);
      nodes.masterGain.gain.setValueAtTime(nodes.masterGain.gain.value, now);
      nodes.masterGain.gain.linearRampToValueAtTime(0, now + fadeSec);
      nodesRef.current = null;

      window.setTimeout(() => {
        nodes.sources.forEach((s) => {
          try {
            s.stop();
            s.disconnect();
          } catch {
            // already stopped
          }
        });
        try {
          nodes.masterGain.disconnect();
        } catch {
          // ignore
        }
        resolve();
      }, Math.ceil(fadeSec * 1000) + 12);
    });
  }

  function startSynced(offsetSec: number) {
    const bufs = buffersRef.current;
    if (!bufs) return;
    const ctx = getSharedAudioContext();
    if (ctx.state === 'suspended') void ctx.resume();

    const masterGain = ctx.createGain();
    masterGain.connect(ctx.destination);
    const startAt = ctx.currentTime + 0.015;
    const dur = Math.min(...bufs.map((b) => b.duration));
    const clamped = Math.max(0, Math.min(Math.max(0, dur - 0.05), offsetSec));

    masterGain.gain.setValueAtTime(0, startAt);
    masterGain.gain.linearRampToValueAtTime(0.95, startAt + FADE_IN_SEC);

    const sources: AudioBufferSourceNode[] = [];
    const gains: GainNode[] = [];

    bufs.forEach((buf, idx) => {
      const g = ctx.createGain();
      g.gain.setValueAtTime(computeTargetGain(idx, soloIndex, muted), startAt);
      const s = ctx.createBufferSource();
      s.buffer = buf;
      s.connect(g).connect(masterGain);
      s.start(startAt, clamped);
      sources.push(s);
      gains.push(g);
    });

    nodesRef.current = { sources, gains, masterGain };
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

    store.pauseOthers(`stems-${title}`);

    if (!buffersRef.current) {
      setIsLoading(true);
      try {
        const ctx = getSharedAudioContext();
        if (ctx.state === 'suspended') void ctx.resume();
        const bufs = await Promise.all(stems.map((st) => loadAudioBuffer(ctx, st.clip)));
        buffersRef.current = bufs;
        setDuration(Math.min(...bufs.map((b) => b.duration)));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load stems');
        setIsLoading(false);
        return;
      }
      setIsLoading(false);
    }

    const dur = Math.min(...buffersRef.current.map((b) => b.duration));
    startSynced(offsetRef.current >= dur - 0.08 ? 0 : offsetRef.current);
  }

  function selectAll() {
    const resetMuted = stems.map(() => false);
    setSoloIndex(null);
    setMuted(resetMuted);
    applyGains(null, resetMuted);
  }

  function toggleSolo(index: number) {
    const nextSolo = soloIndex === index ? null : index;
    setSoloIndex(nextSolo);
    applyGains(nextSolo, muted);
  }

  function toggleMute(index: number) {
    const nextMuted = muted.map((m, i) => (i === index ? !m : m));
    setSoloIndex(null);
    setMuted(nextMuted);
    applyGains(null, nextMuted);
  }

  useEffect(() => {
    const onPauseOthers = (e: Event) => {
      const id = (e as CustomEvent<{ sourceId?: string }>).detail?.sourceId;
      if (id !== `stems-${title}` && playingRef.current) {
        void fadeOutStop(FADE_OUT_SEC).then(() => setIsPlaying(false));
      }
    };
    window.addEventListener('meend:pause-others', onPauseOthers);
    return () => {
      window.removeEventListener('meend:pause-others', onPauseOthers);
      void fadeOutStop(0.04);
    };
  }, [title]);

  const allActive = soloIndex === null && muted.every((m) => !m);

  return (
    <div className="craft-module">
      <div className="craft-head">
        <div className="craft-title-group">
          <h3 className="craft-title">{title}</h3>
          <p className="craft-caption">{error ?? caption}</p>
        </div>

        <div className="craft-controls">
          <span className="mono craft-status">
            {formatTime(currentTime)} / {formatTime(duration || 10)}
          </span>
          <button
            type="button"
            className="mono craft-play-btn"
            data-playing={isPlaying ? 'true' : 'false'}
            onClick={() => void togglePlay()}
          >
            {isLoading ? 'Loading…' : isPlaying ? 'Pause' : 'Play stems'}
          </button>
        </div>
      </div>

      <div className="stem-pills" role="group" aria-label={`Solo or mute stems for ${title}`}>
        <button
          type="button"
          className="mono stem-all-btn"
          aria-pressed={allActive}
          onClick={selectAll}
        >
          All
        </button>

        {stems.map((stem, i) => {
          const isActive = soloIndex === null ? !muted[i] : soloIndex === i;
          return (
            <div className="stem-group" key={stem.label} data-active={isActive ? 'true' : 'false'}>
              <button
                type="button"
                className="mono stem-btn"
                data-active={isActive ? 'true' : 'false'}
                aria-pressed={soloIndex === i}
                onClick={() => toggleSolo(i)}
                title={`Solo ${stem.label}`}
              >
                {stem.label}
              </button>
              <button
                type="button"
                className="mono stem-mute-btn"
                aria-pressed={muted[i]}
                aria-label={`${muted[i] ? 'Unmute' : 'Mute'} ${stem.label}`}
                onClick={() => toggleMute(i)}
              >
                M
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
