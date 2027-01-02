import { useEffect, useRef, useState } from 'preact/hooks';
import { getAudioStore, getSharedAudioContext } from '../../lib/audioStore';

const STORAGE_KEY = 'meend:ambient-enabled';
const FADE_IN_SEC = 0.35;
const FADE_OUT_SEC = 0.15;
const TARGET_GAIN = 0.085;
const BAR_COUNT = 28;

// Signal Coral on Ember Pine circular visualizer palette
const EMBER_DISC = '#081c1f';
const EMBER_RING = '#12313a';
const MINT_NOMINAL = '#7fb5a8';
const GOLD_HOT = '#ffc857';
const SIGNAL_CORAL = '#ff4f5e';
const IDLE_TICK = 'rgba(224, 220, 203, 0.26)';

/**
 * Circular NCS-style acoustic canvas visualizer (`transition:persist="meend-ambient"`).
 * Renders an ebony center disc surrounded by peacock teal / warm brass radial spectrum
 * ticks driven by Web Audio AnalyserNode when ambient tanpura drone is enabled.
 * Strictly zero autoplay; auto-ducks cleanly when the main AudioRail plays.
 */
export default function AmbientCornerWidget() {
  const store = getAudioStore();
  const [enabled, setEnabled] = useState(false);
  const [ducked, setDucked] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const droneRunningRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const enabledRef = useRef(false);
  const duckedRef = useRef(false);

  function drawFrame(active: boolean) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = canvas.clientWidth || 56;
    if (canvas.width !== Math.round(size * dpr) || canvas.height !== Math.round(size * dpr)) {
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const outerR = size * 0.45;
    const innerR = size * 0.26;

    // Ember Pine center disc
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.fillStyle = EMBER_DISC;
    ctx.fill();
    ctx.strokeStyle = active ? SIGNAL_CORAL : 'rgba(224, 220, 203, 0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Small inner core indicator
    ctx.beginPath();
    ctx.arc(cx, cy, active ? 3.2 : 2.3, 0, Math.PI * 2);
    ctx.fillStyle = active ? SIGNAL_CORAL : MINT_NOMINAL;
    ctx.fill();

    // Radial spectrum ticks
    let freqData: Uint8Array | null = null;
    if (active && analyserRef.current) {
      freqData = new Uint8Array(analyserRef.current.frequencyBinCount);
      analyserRef.current.getByteFrequencyData(freqData as Uint8Array<ArrayBuffer>);
    }

    const now = performance.now() * 0.0022;
    for (let i = 0; i < BAR_COUNT; i++) {
      const angle = (i / BAR_COUNT) * Math.PI * 2 - Math.PI / 2;
      let amp = 0.14;
      if (active) {
        const bin = freqData ? freqData[i % Math.min(freqData.length, 32)] / 255 : 0;
        const gentleWave = 0.28 + 0.24 * Math.sin(now + i * 0.55) + 0.14 * Math.cos(now * 0.7 - i * 0.3);
        amp = Math.max(0.18, Math.min(1, bin * 0.65 + gentleWave * 0.55));
      }

      const r0 = innerR + 2.5;
      const r1 = r0 + Math.max(2.5, (outerR - r0) * amp);

      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
      ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
      ctx.lineWidth = active ? 1.5 : 1;
      ctx.lineCap = 'round';
      ctx.strokeStyle = active
        ? amp > 0.72
          ? SIGNAL_CORAL
          : amp > 0.48
            ? GOLD_HOT
            : MINT_NOMINAL
        : IDLE_TICK;
      ctx.stroke();
    }

    // Subtle center ring accent when muted
    if (!active) {
      ctx.beginPath();
      ctx.arc(cx, cy, innerR - 3, 0, Math.PI * 2);
      ctx.strokeStyle = EMBER_RING;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function stopVisualizer() {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    drawFrame(false);
  }

  function startVisualizer() {
    stopVisualizer();
    const tick = () => {
      if (!enabledRef.current || duckedRef.current) {
        drawFrame(false);
        return;
      }
      drawFrame(true);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }

  function ensureDrone(ctx: AudioContext) {
    if (droneRunningRef.current && masterGainRef.current) return;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0, ctx.currentTime);

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.82;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, ctx.currentTime);
    filter.Q.setValueAtTime(0.7, ctx.currentTime);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.09, ctx.currentTime);
    lfoGain.gain.setValueAtTime(140, ctx.currentTime);
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();

    // Warm D2 / A2 / D3 / A3 tanpura drone bed
    const specs: Array<{ f: number; type: OscillatorType; g: number; detune: number }> = [
      { f: 73.42, type: 'sine', g: 0.42, detune: -2 },
      { f: 73.42, type: 'triangle', g: 0.16, detune: 3 },
      { f: 110.0, type: 'sine', g: 0.3, detune: 1.5 },
      { f: 146.83, type: 'sine', g: 0.22, detune: -2.5 },
      { f: 220.0, type: 'sine', g: 0.09, detune: 4 },
    ];

    specs.forEach((spec) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = spec.type;
      osc.frequency.setValueAtTime(spec.f, ctx.currentTime);
      osc.detune.setValueAtTime(spec.detune, ctx.currentTime);
      g.gain.setValueAtTime(spec.g, ctx.currentTime);
      osc.connect(g).connect(filter);
      osc.start();
    });

    filter.connect(master).connect(analyser).connect(ctx.destination);
    masterGainRef.current = master;
    analyserRef.current = analyser;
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
    g.gain.linearRampToValueAtTime(0.045, now + 0.018);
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
    drawFrame(false);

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

  return (
    <button
      type="button"
      className="ambient-disc-btn"
      data-active={isActive ? 'true' : 'false'}
      data-ducked={ducked ? 'true' : 'false'}
      aria-pressed={enabled}
      aria-label={enabled ? 'Mute ambient tanpura drone' : 'Play ambient tanpura drone'}
      title={enabled ? (ducked ? 'Ambient paused during playback' : 'Ambient drone on') : 'Play ambient drone'}
      onClick={toggleAmbient}
    >
      <canvas
        ref={canvasRef}
        className="ambient-disc-canvas"
        width="112"
        height="112"
        aria-hidden="true"
      />
    </button>
  );
}
