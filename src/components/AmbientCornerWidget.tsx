import { useEffect, useRef, useState } from 'preact/hooks';
import { getAudioStore, getSharedAudioContext } from '../lib/audioStore';

const STORAGE_KEY = 'meend:ambient-enabled';
const FADE_IN_SEC = 0.35;
const FADE_OUT_SEC = 0.15; // crisp 150ms auto-duck when main AudioRail plays
const TARGET_GAIN = 0.085;

/**
 * Corner Ambient Audio & Visualizer Widget (`transition:persist="meend-ambient"`).
 * Synthesizes a gentle, warm tanpura-inspired fifth + octave harmonic pad drone
 * (no harsh sine beeps!) plus an optional soft plucked harmonic slide SFX on route changes.
 * Strictly zero autoplay; persists preference in sessionStorage; auto-fades out when
 * main AudioRail plays.
 */
export default function AmbientCornerWidget() {
  const store = getAudioStore();
  const [enabled, setEnabled] = useState(false);
  const [ducked, setDucked] = useState(false);
  const [phase, setPhase] = useState(0);

  const masterGainRef = useRef<GainNode | null>(null);
  const droneRunningRef = useRef(false);
  const nodesRef = useRef<{ oscs: OscillatorNode[]; lfo: OscillatorNode; filter: BiquadFilterNode } | null>(null);
  const rafRef = useRef<number | null>(null);
  const enabledRef = useRef(false);
  const duckedRef = useRef(false);

  function stopVisualizer() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }

  function startVisualizer() {
    stopVisualizer();
    const tick = (now: number) => {
      if (!enabledRef.current || duckedRef.current) return;
      setPhase(now * 0.003);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }

  function ensureDrone(ctx: AudioContext) {
    if (droneRunningRef.current && masterGainRef.current) return;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0, ctx.currentTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, ctx.currentTime);
    filter.Q.setValueAtTime(0.7, ctx.currentTime);

    // Subtle slow breathing filter sweep (tanpura resonance shimmer)
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.09, ctx.currentTime);
    lfoGain.gain.setValueAtTime(140, ctx.currentTime);
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();

    // Warm D2 / A2 / D3 / F#3 gentle tanpura chord bed with subtle beating detune
    const specs: Array<{ f: number; type: OscillatorType; g: number; detune: number }> = [
      { f: 73.42, type: 'sine', g: 0.42, detune: -2 },
      { f: 73.42, type: 'triangle', g: 0.16, detune: 3 },
      { f: 110.0, type: 'sine', g: 0.3, detune: 1.5 },
      { f: 146.83, type: 'sine', g: 0.22, detune: -2.5 },
      { f: 220.0, type: 'sine', g: 0.09, detune: 4 },
    ];

    const oscs = specs.map((spec) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = spec.type;
      osc.frequency.setValueAtTime(spec.f, ctx.currentTime);
      osc.detune.setValueAtTime(spec.detune, ctx.currentTime);
      g.gain.setValueAtTime(spec.g, ctx.currentTime);
      osc.connect(g).connect(filter);
      osc.start();
      return osc;
    });

    filter.connect(master).connect(ctx.destination);
    masterGainRef.current = master;
    nodesRef.current = { oscs, lfo, filter };
    droneRunningRef.current = true;
  }

  function rampTo(target: number, sec: number) {
    const g = masterGainRef.current;
    if (!g) return;
    const ctx = getSharedAudioContext();
    const now = ctx.currentTime;
    g.gain.cancelScheduledValues(now);
    g.gain.setValueAtTime(g.gain.value, now);
    g.gain.linearRampToValueAtTime(target, now + sec);
  }

  function playSlideChime(routeIdx: number) {
    if (!enabledRef.current || duckedRef.current) return;
    const ctx = getSharedAudioContext();
    if (ctx.state === 'suspended') return;
    // Soft plucked harmonic meend slide mapped to the 4 strings (Sa, Ga, Pa, Ni)
    const freqs = [293.66, 369.99, 440.0, 554.37];
    const targetF = freqs[routeIdx % freqs.length] ?? 293.66;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(980, now);

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(targetF * 0.94, now);
    osc.frequency.exponentialRampToValueAtTime(targetF, now + 0.16);

    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.05, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

    osc.connect(filter).connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.58);
  }

  function toggleAmbient() {
    const next = !enabledRef.current;
    enabledRef.current = next;
    setEnabled(next);
    try {
      sessionStorage.setItem(STORAGE_KEY, next ? '1' : '0');
    } catch {
      // ignore storage errors
    }

    if (next) {
      const ctx = getSharedAudioContext();
      if (ctx.state === 'suspended') void ctx.resume();
      ensureDrone(ctx);
      if (!duckedRef.current && !store.getState().isPlaying) {
        rampTo(TARGET_GAIN, FADE_IN_SEC);
        startVisualizer();
      }
    } else {
      rampTo(0, FADE_OUT_SEC);
      stopVisualizer();
    }
  }

  useEffect(() => {
    // Restore visual preference from sessionStorage without violating autoplay policy
    // (AudioContext only starts/resumes on explicit user gesture).
    let wantsResume = false;
    try {
      wantsResume = sessionStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      wantsResume = false;
    }

    const unsub = store.subscribe((state) => {
      const shouldDuck = state.isPlaying;
      if (shouldDuck !== duckedRef.current) {
        duckedRef.current = shouldDuck;
        setDucked(shouldDuck);
        if (enabledRef.current) {
          rampTo(shouldDuck ? 0 : TARGET_GAIN, shouldDuck ? FADE_OUT_SEC : FADE_IN_SEC);
          if (shouldDuck) stopVisualizer();
          else startVisualizer();
        }
      }
    });

    const onPauseOthers = (e: Event) => {
      const sourceId = (e as CustomEvent<{ sourceId?: string }>).detail?.sourceId;
      if (sourceId && sourceId !== 'ambient-drone') {
        duckedRef.current = true;
        setDucked(true);
        if (enabledRef.current) {
          rampTo(0, FADE_OUT_SEC);
          stopVisualizer();
        }
      }
    };

    const onRouteSlide = (e: Event) => {
      const idx = (e as CustomEvent<{ toIndex?: number }>).detail?.toIndex ?? 0;
      playSlideChime(idx);
    };

    // If user had ambient enabled earlier in this session, resume smoothly on next gesture
    const onFirstGesture = () => {
      if (wantsResume && !enabledRef.current) {
        wantsResume = false;
        enabledRef.current = true;
        setEnabled(true);
        const ctx = getSharedAudioContext();
        if (ctx.state === 'suspended') void ctx.resume();
        ensureDrone(ctx);
        if (!duckedRef.current && !store.getState().isPlaying) {
          rampTo(TARGET_GAIN, FADE_IN_SEC);
          startVisualizer();
        }
      }
    };

    window.addEventListener('meend:pause-others', onPauseOthers);
    window.addEventListener('meend:route-slide', onRouteSlide);
    if (wantsResume) {
      window.addEventListener('pointerdown', onFirstGesture, { once: true });
    }

    return () => {
      unsub();
      stopVisualizer();
      window.removeEventListener('meend:pause-others', onPauseOthers);
      window.removeEventListener('meend:route-slide', onRouteSlide);
      window.removeEventListener('pointerdown', onFirstGesture);
    };
  }, []);

  const isActive = enabled && !ducked;
  const bars = [0, 1, 2, 3, 4].map((i) => {
    if (!isActive) return 0.22;
    const wave =
      0.5 +
      0.32 * Math.sin(phase * (1.2 + i * 0.28) + i * 1.15) +
      0.18 * Math.cos(phase * (0.7 + i * 0.19) + i * 2.3);
    return Math.max(0.24, Math.min(1, wave));
  });

  return (
    <button
      type="button"
      className="ambient-widget"
      data-active={isActive ? 'true' : 'false'}
      data-ducked={ducked ? 'true' : 'false'}
      aria-pressed={enabled}
      aria-label={enabled ? 'Mute ambient studio drone' : 'Play ambient studio drone'}
      onClick={toggleAmbient}
    >
      <span className="ambient-bars" aria-hidden="true">
        {bars.map((scale, i) => (
          <span
            key={i}
            className="ambient-bar"
            style={{ transform: `scaleY(${scale.toFixed(3)})` }}
          />
        ))}
      </span>
      <span className="mono ambient-label">
        {enabled ? (ducked ? 'Sound · Paused' : 'Sound · On') : 'Sound · Off'}
      </span>
    </button>
  );
}
