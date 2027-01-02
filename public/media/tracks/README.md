# Track Audio & Stems (`public/media/tracks/`)

Drop real exported audio clips and synced stems for individual tracks here (for example: `nagakiba.mp3`, `ranjha-sketch.mp3`, `ranjha-final.mp3`, `ranjha-stem-guitar.mp3`).

For themed rescore project folders (Evangelion, DOOM, etc.), put their media in `public/media/projects/<folder>/` instead.

## Recommended Export Specs

- **Format:** MP3 (192 kbps, 44.1 kHz stereo) or WAV
- **Length:** 30–60s excerpts for tracks; 15–45s for the studio reel
- **Sync rule:** Any `sketchClip` / `finalClip` A/B pair or group of stems must start on the exact same bar and share identical duration.

## Generate Waveform Peaks

After dropping new audio files here (`.wav` works natively; `.mp3`/`.flac`/`.m4a`/`.ogg` use `ffmpeg` if installed on `PATH`), run:

```bash
node scripts/generate-peaks.mjs
```

Or for one specific file:

```bash
node scripts/generate-peaks.mjs public/media/tracks/my-track.mp3
```

Then register the new JSON filename from `src/data/peaks/` in `src/data/peaks/index.ts`, and update `audioClip` / `peaksJson` in the matching `src/content/tracks/*.json` file.

> Note: temporary placeholder WAVs currently live in `public/media/test-audio/` until real exports are dropped in. Do not delete `public/media/test-audio/` until every track JSON and `src/components/audio/AudioRail.tsx` points to your real files.
