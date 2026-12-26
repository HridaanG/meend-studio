/**
 * Generate lightweight, harmonious ambient WAV test fixtures for Meend v0.4 QA.
 * Pure Node.js — zero external dependencies. Outputs 22.05 kHz 16-bit mono PCM WAV files.
 *
 * Usage: node scripts/generate-test-audio.mjs
 */

import fs from 'node:fs';
import path from 'node:path';

const SAMPLE_RATE = 22050;
const OUT_DIR = path.resolve(process.cwd(), 'public/media/test-audio');

fs.mkdirSync(OUT_DIR, { recursive: true });

function midiToHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function writeWav(filePath, samples) {
  const numSamples = samples.length;
  const dataSize = numSamples * 2;
  const buf = Buffer.alloc(44 + dataSize);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM chunk size
  buf.writeUInt16LE(1, 20); // PCM format
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(SAMPLE_RATE * 2, 28); // byte rate
  buf.writeUInt16LE(2, 32); // block align
  buf.writeUInt16LE(16, 34); // bits per sample
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-0.98, Math.min(0.98, samples[i]));
    buf.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  fs.writeFileSync(filePath, buf);
  const kb = (buf.length / 1024).toFixed(1);
  console.log(`  wrote ${path.relative(process.cwd(), filePath)} (${(numSamples / SAMPLE_RATE).toFixed(1)}s, ${kb} KB)`);
}

// Simple one-pole low-pass filter to keep tones warm and analog-feeling
function lowPass(samples, cutoffHz) {
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const dt = 1 / SAMPLE_RATE;
  const alpha = dt / (rc + dt);
  const out = new Float32Array(samples.length);
  let prev = 0;
  for (let i = 0; i < samples.length; i++) {
    prev += alpha * (samples[i] - prev);
    out[i] = prev;
  }
  return out;
}

// Normalize gently to a target peak with smooth edge fades (zero clicks)
function finalize(samples, peak = 0.72) {
  const len = samples.length;
  const fadeIn = Math.min(len, Math.floor(SAMPLE_RATE * 0.12));
  const fadeOut = Math.min(len, Math.floor(SAMPLE_RATE * 0.25));
  let maxAbs = 0.0001;
  for (let i = 0; i < len; i++) {
    const a = Math.abs(samples[i]);
    if (a > maxAbs) maxAbs = a;
  }
  const gain = peak / maxAbs;
  for (let i = 0; i < len; i++) {
    let env = 1;
    if (i < fadeIn) env *= i / fadeIn;
    if (i > len - fadeOut) env *= (len - i) / fadeOut;
    samples[i] = samples[i] * gain * env;
  }
  return samples;
}

function addPadChord(buf, startSec, durSec, midis, amp = 0.18, detuneCents = 5, brightness = 0.28) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  const atk = Math.max(1, Math.floor(durSec * 0.22 * SAMPLE_RATE));
  const rel = Math.max(1, Math.floor(durSec * 0.34 * SAMPLE_RATE));
  const detuneRatio = Math.pow(2, detuneCents / 1200);

  for (let i = 0; i < len && start + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    let env = 1;
    if (i < atk) env = 0.5 * (1 - Math.cos((Math.PI * i) / atk));
    else if (i > len - rel) env = 0.5 * (1 + Math.cos((Math.PI * (i - (len - rel))) / rel));

    let v = 0;
    for (const m of midis) {
      const f = midiToHz(m);
      const w1 = Math.sin(2 * Math.PI * f * t);
      const w2 = Math.sin(2 * Math.PI * f * detuneRatio * t + 0.6);
      const h2 = Math.sin(4 * Math.PI * f * t) * brightness;
      v += (w1 * 0.55 + w2 * 0.32 + h2 * 0.13);
    }
    buf[start + i] += (v / midis.length) * amp * env;
  }
}

function addRhodesPluck(buf, startSec, durSec, midi, amp = 0.22) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  const f = midiToHz(midi);
  for (let i = 0; i < len && start + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const atk = Math.min(1, t / 0.015);
    const body = Math.exp(-t * 1.9);
    const bell = Math.exp(-t * 7.5);
    const sig =
      Math.sin(2 * Math.PI * f * t) * body * 0.78 +
      Math.sin(4 * Math.PI * f * t) * bell * 0.18 +
      Math.sin(6 * Math.PI * f * t) * bell * 0.06;
    buf[start + i] += sig * amp * atk;
  }
}

function addGlideLead(buf, startSec, durSec, fromMidi, toMidi, amp = 0.2) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  let phase = 0;
  for (let i = 0; i < len && start + i < buf.length; i++) {
    const p = i / len;
    const t = i / SAMPLE_RATE;
    // Smooth meend pitch glide across first 45% of note
    const glideP = Math.min(1, p / 0.45);
    const ease = 1 - Math.pow(1 - glideP, 3);
    const midi = fromMidi + (toMidi - fromMidi) * ease;
    const f = midiToHz(midi) * (1 + 0.0025 * Math.sin(2 * Math.PI * 4.8 * t));
    phase += (2 * Math.PI * f) / SAMPLE_RATE;

    const env =
      Math.min(1, p / 0.12) *
      (p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1);
    buf[start + i] += (Math.sin(phase) * 0.8 + Math.sin(phase * 2) * 0.15) * amp * env;
  }
}

function addSoftPulse(buf, bpm, durSec, amp = 0.34, withBrushes = true) {
  const beatSec = 60 / bpm;
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };

  for (let b = 0; b * beatSec < durSec; b++) {
    const startSec = b * beatSec;
    const start = Math.floor(startSec * SAMPLE_RATE);

    // Warm soft kick on beats 0, 2 (and subtle ghost on 2.75)
    if (b % 4 === 0 || b % 4 === 2) {
      const kLen = Math.floor(0.28 * SAMPLE_RATE);
      let phase = 0;
      for (let i = 0; i < kLen && start + i < buf.length; i++) {
        const t = i / SAMPLE_RATE;
        const f = 48 + 72 * Math.exp(-t * 28);
        phase += (2 * Math.PI * f) / SAMPLE_RATE;
        const env = Math.min(1, t / 0.006) * Math.exp(-t * 9.5);
        buf[start + i] += Math.sin(phase) * amp * env;
      }
    }

    // Soft brushed rim/shaker on off-beats
    if (withBrushes) {
      const offStart = Math.floor((startSec + beatSec * 0.5) * SAMPLE_RATE);
      const sLen = Math.floor(0.08 * SAMPLE_RATE);
      for (let i = 0; i < sLen && offStart + i < buf.length; i++) {
        const t = i / SAMPLE_RATE;
        const env = Math.min(1, t / 0.008) * Math.exp(-t * 42);
        buf[offStart + i] += rand() * amp * 0.14 * env;
      }
    }
  }
}

function addDrone(buf, _durSec, rootMidi, amp = 0.12) {
  const f1 = midiToHz(rootMidi);
  const f2 = midiToHz(rootMidi + 7); // fifth
  let seed = 9001;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };
  for (let i = 0; i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const swell = 0.72 + 0.28 * Math.sin(2 * Math.PI * 0.14 * t);
    const tone =
      Math.sin(2 * Math.PI * f1 * t) * 0.52 +
      Math.sin(2 * Math.PI * f2 * t + 0.4) * 0.34 +
      rand() * 0.045;
    buf[i] += tone * amp * swell;
  }
}

function addSubBass(buf, _durSec, roots, chordDurSec, amp = 0.26) {
  roots.forEach((midi, idx) => {
    const startSec = idx * chordDurSec;
    const start = Math.floor(startSec * SAMPLE_RATE);
    const len = Math.floor(chordDurSec * SAMPLE_RATE);
    const f = midiToHz(midi);
    const atk = Math.floor(0.08 * SAMPLE_RATE);
    const rel = Math.floor(0.28 * SAMPLE_RATE);
    for (let i = 0; i < len && start + i < buf.length; i++) {
      const t = i / SAMPLE_RATE;
      let env = 1;
      if (i < atk) env = i / atk;
      else if (i > len - rel) env = (len - i) / rel;
      buf[start + i] += Math.sin(2 * Math.PI * f * t) * amp * env;
    }
  });
}

console.log('Generating Meend v0.4 musical WAV test fixtures...');

// 1. Studio Reel (15s sampler, D minor9 progression)
{
  const dur = 15;
  const buf = new Float32Array(dur * SAMPLE_RATE);
  const chords = [
    [50, 57, 60, 64, 65], // Dm9
    [46, 53, 57, 60, 62], // Bbmaj9
    [43, 50, 53, 57, 58], // Gm9
    [45, 52, 55, 57, 62], // A7sus4
  ];
  const cd = dur / chords.length;
  addDrone(buf, dur, 38, 0.12);
  addSubBass(buf, dur, [38, 34, 31, 33], cd, 0.28);
  addSoftPulse(buf, 86, dur, 0.26, true);
  chords.forEach((c, i) => {
    addPadChord(buf, i * cd, cd * 1.15, c, 0.26, 6, 0.28);
    c.slice(1).forEach((m, j) => addRhodesPluck(buf, i * cd + j * 0.42, 2.2, m + 12, 0.08));
  });
  addGlideLead(buf, 1.4, 2.8, 69, 72, 0.18);
  addGlideLead(buf, 5.2, 2.8, 72, 74, 0.17);
  addGlideLead(buf, 9.0, 2.6, 70, 69, 0.18);
  addGlideLead(buf, 12.1, 2.4, 67, 69, 0.17);
  writeWav(path.join(OUT_DIR, 'reel.wav'), finalize(lowPass(buf, 3400), 0.72));
}

// 2. Synced 10s A/B Pair: Track 01 (Raat Bhar) — Sketch vs Final
{
  const dur = 10;
  const chords = [
    [50, 57, 60, 64], // Dm9
    [46, 53, 57, 62], // Bbmaj7#9
    [43, 50, 53, 58], // Gm7
    [45, 52, 55, 60], // Am7
  ];
  const cd = dur / chords.length;

  // Sketch: bare dry narrow keys (no sub, no pulse, no glide lead)
  const sketch = new Float32Array(dur * SAMPLE_RATE);
  chords.forEach((c, i) => {
    c.forEach((m, j) => addRhodesPluck(sketch, i * cd + j * 0.16, 1.75, m, 0.18));
  });
  writeWav(path.join(OUT_DIR, 'track-01-sketch.wav'), finalize(lowPass(sketch, 1150), 0.56));

  // Final: rich finished texture on the exact same 10s grid
  const finalBuf = new Float32Array(dur * SAMPLE_RATE);
  addDrone(finalBuf, dur, 38, 0.14);
  addSubBass(finalBuf, dur, [38, 34, 31, 33], cd, 0.32);
  addSoftPulse(finalBuf, 86, dur, 0.32, true);
  chords.forEach((c, i) => {
    addPadChord(finalBuf, i * cd, cd * 1.18, c, 0.3, 8, 0.38);
    c.forEach((m, j) => addRhodesPluck(finalBuf, i * cd + j * 0.16, 2.3, m + 12, 0.1));
  });
  addGlideLead(finalBuf, 0.7, 2.1, 69, 72, 0.22);
  addGlideLead(finalBuf, 3.2, 2.0, 74, 72, 0.2);
  addGlideLead(finalBuf, 5.7, 2.1, 70, 69, 0.21);
  addGlideLead(finalBuf, 8.0, 1.8, 65, 69, 0.2);
  writeWav(path.join(OUT_DIR, 'track-01-final.wav'), finalize(lowPass(finalBuf, 4400), 0.76));
}

// 3. Four synced 10s Stems (sum cleanly together for StemSoloBar showcase)
{
  const dur = 10;
  const chords = [
    [54, 61, 64, 68], // F#m9
    [50, 57, 61, 66], // Dmaj9
    [47, 54, 57, 62], // Bm9
    [49, 56, 59, 64], // C#m7
  ];
  const cd = dur / chords.length;

  const rhythm = new Float32Array(dur * SAMPLE_RATE);
  addSoftPulse(rhythm, 98, dur, 0.5, true);
  writeWav(path.join(OUT_DIR, 'stem-rhythm.wav'), finalize(lowPass(rhythm, 3200), 0.68));

  const harmony = new Float32Array(dur * SAMPLE_RATE);
  chords.forEach((c, i) => {
    addPadChord(harmony, i * cd, cd * 1.12, c, 0.34, 6, 0.3);
    c.slice(0, 3).forEach((m, j) => addRhodesPluck(harmony, i * cd + j * 0.28, 1.9, m, 0.14));
  });
  writeWav(path.join(OUT_DIR, 'stem-harmony.wav'), finalize(lowPass(harmony, 2600), 0.66));

  const texture = new Float32Array(dur * SAMPLE_RATE);
  addDrone(texture, dur, 42, 0.28);
  writeWav(path.join(OUT_DIR, 'stem-texture.wav'), finalize(lowPass(texture, 1800), 0.54));

  const lead = new Float32Array(dur * SAMPLE_RATE);
  addGlideLead(lead, 0.5, 2.0, 73, 76, 0.32);
  addGlideLead(lead, 3.0, 2.0, 78, 76, 0.28);
  addGlideLead(lead, 5.6, 2.0, 74, 73, 0.3);
  addGlideLead(lead, 8.0, 1.7, 71, 73, 0.28);
  writeWav(path.join(OUT_DIR, 'stem-lead.wav'), finalize(lowPass(lead, 3600), 0.64));
}

// 4. Short 8s clips for remaining seeded tracks
const shortTracks = [
  { name: 'kagaz-ka-chand.wav', bpm: 74, root: 44, chords: [[56, 60, 63, 67], [53, 56, 60, 65], [51, 55, 58, 63], [49, 53, 56, 60]] },
  { name: 'dhoop-chhaon.wav', bpm: 98, root: 42, chords: [[54, 61, 64, 68], [50, 57, 61, 66], [47, 54, 57, 62], [49, 56, 59, 64]] },
  { name: 'khali-kamra.wav', bpm: 112, root: 36, chords: [[48, 55, 58, 63], [46, 53, 58, 62], [44, 51, 55, 60], [43, 50, 55, 58]] },
  { name: 'nadi-ke-us-paar.wav', bpm: 82, root: 40, chords: [[52, 59, 62, 66], [48, 55, 59, 64], [45, 52, 55, 59], [47, 54, 57, 62]] },
  { name: 'baarish-sketch.wav', bpm: 92, root: 43, chords: [[55, 59, 62, 66], [52, 55, 59, 62], [48, 52, 55, 59], [50, 54, 57, 62]] },
];

for (const st of shortTracks) {
  const dur = 8;
  const cd = dur / st.chords.length;
  const buf = new Float32Array(dur * SAMPLE_RATE);
  addDrone(buf, dur, st.root, 0.12);
  addSubBass(buf, dur, st.chords.map((c) => c[0] - 12), cd, 0.24);
  addSoftPulse(buf, st.bpm, dur, 0.22, st.name !== 'khali-kamra.wav');
  st.chords.forEach((c, i) => {
    addPadChord(buf, i * cd, cd * 1.15, c, 0.26, 5, 0.25);
    addRhodesPluck(buf, i * cd + 0.25, 1.5, c[2] + 12, 0.1);
  });
  addGlideLead(buf, 1.0, 2.2, st.chords[0][2] + 12, st.chords[1][2] + 12, 0.15);
  addGlideLead(buf, 4.8, 2.2, st.chords[2][2] + 12, st.chords[3][2] + 12, 0.15);
  writeWav(path.join(OUT_DIR, st.name), finalize(lowPass(buf, 2900), 0.7));
}

console.log('Done.');
