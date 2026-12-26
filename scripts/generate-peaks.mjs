/**
 * Generate compact normalized 80-bar waveform peak JSON arrays into src/data/peaks/.
 *
 * v2 handoff: run this script after dropping real producer audio into public/media/.
 * - Supports uncompressed PCM WAV natively (zero dependencies).
 * - Automatically falls back to `ffmpeg` if available on PATH for .mp3 / .flac / .m4a / .ogg.
 *
 * Usage:
 *   node scripts/generate-peaks.mjs                      # scans all audio files under public/media/
 *   node scripts/generate-peaks.mjs path/to/track.wav    # processes specific file(s)
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const BAR_COUNT = 80;
const MEDIA_ROOT = path.resolve(process.cwd(), 'public/media');
const OUT_DIR = path.resolve(process.cwd(), 'src/data/peaks');
const SUPPORTED_EXT = new Set(['.wav', '.mp3', '.flac', '.m4a', '.ogg']);

fs.mkdirSync(OUT_DIR, { recursive: true });

function parseWavPcm(buf) {
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('Not a valid RIFF/WAVE file');
  }
  let offset = 12;
  let channels = 1;
  let bitsPerSample = 16;
  let audioFormat = 1;
  let dataStart = -1;
  let dataSize = 0;

  while (offset + 8 <= buf.length) {
    const id = buf.toString('ascii', offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    offset += 8;
    if (id === 'fmt ') {
      audioFormat = buf.readUInt16LE(offset);
      channels = buf.readUInt16LE(offset + 2);
      bitsPerSample = buf.readUInt16LE(offset + 14);
    } else if (id === 'data') {
      dataStart = offset;
      dataSize = size;
      break;
    }
    offset += size + (size % 2);
  }

  if (dataStart < 0 || dataSize <= 0) {
    throw new Error('WAV missing data chunk');
  }

  const bytesPerSample = bitsPerSample / 8;
  const frameCount = Math.floor(dataSize / (bytesPerSample * channels));
  const mono = new Float32Array(frameCount);

  for (let i = 0; i < frameCount; i++) {
    const pos = dataStart + i * channels * bytesPerSample;
    let sum = 0;
    for (let ch = 0; ch < channels; ch++) {
      const p = pos + ch * bytesPerSample;
      if (audioFormat === 3 && bitsPerSample === 32) {
        sum += buf.readFloatLE(p);
      } else if (bitsPerSample === 16) {
        sum += buf.readInt16LE(p) / 32768;
      } else if (bitsPerSample === 24) {
        const b = buf.readIntLE(p, 3);
        sum += b / 8388608;
      } else if (bitsPerSample === 32) {
        sum += buf.readInt32LE(p) / 2147483648;
      } else if (bitsPerSample === 8) {
        sum += (buf.readUInt8(p) - 128) / 128;
      }
    }
    mono[i] = sum / channels;
  }

  return mono;
}

function decodeWithFfmpeg(filePath) {
  const raw = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', filePath, '-ac', '1', '-ar', '22050', '-f', 'f32le', 'pipe:1'],
    { maxBuffer: 64 * 1024 * 1024 }
  );
  return new Float32Array(raw.buffer, raw.byteOffset, Math.floor(raw.byteLength / 4));
}

function computePeaks(samples, bars = BAR_COUNT) {
  const blockSize = Math.max(1, Math.floor(samples.length / bars));
  const rawPeaks = [];
  let maxVal = 0.0001;

  for (let i = 0; i < bars; i++) {
    const start = i * blockSize;
    const end = i === bars - 1 ? samples.length : Math.min(samples.length, start + blockSize);
    let peak = 0;
    let sqSum = 0;
    const count = Math.max(1, end - start);
    for (let j = start; j < end; j++) {
      const a = Math.abs(samples[j]);
      if (a > peak) peak = a;
      sqSum += a * a;
    }
    const rms = Math.sqrt(sqSum / count);
    // Blend RMS + peak so musical dynamics feel natural without flat walls
    const blended = peak * 0.48 + rms * 0.52;
    rawPeaks.push(blended);
    if (blended > maxVal) maxVal = blended;
  }

  return rawPeaks.map((v) => Number(Math.max(0.06, Math.min(1, v / maxVal)).toFixed(3)));
}

function walkAudioFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkAudioFiles(full));
    } else if (SUPPORTED_EXT.has(path.extname(entry.name).toLowerCase())) {
      results.push(full);
    }
  }
  return results;
}

const args = process.argv.slice(2);
const targets = args.length > 0 ? args.map((p) => path.resolve(process.cwd(), p)) : walkAudioFiles(MEDIA_ROOT);

if (targets.length === 0) {
  console.log('No audio files found under public/media/. Run `npm run audio:generate` first.');
  process.exit(0);
}

console.log(`Generating ${BAR_COUNT}-bar waveform peaks for ${targets.length} file(s)...`);

for (const filePath of targets) {
  const ext = path.extname(filePath).toLowerCase();
  const baseName = path.basename(filePath, ext);
  try {
    const samples =
      ext === '.wav' ? parseWavPcm(fs.readFileSync(filePath)) : decodeWithFfmpeg(filePath);
    const peaks = computePeaks(samples, BAR_COUNT);
    const outPath = path.join(OUT_DIR, `${baseName}.json`);
    fs.writeFileSync(outPath, `${JSON.stringify({ bars: BAR_COUNT, peaks })}\n`);
    const bytes = fs.statSync(outPath).size;
    console.log(`  peaks ${path.relative(process.cwd(), outPath)} (${bytes} B)`);
  } catch (err) {
    console.warn(`  skipped ${path.relative(process.cwd(), filePath)}: ${err.message}`);
  }
}

console.log('Done.');
