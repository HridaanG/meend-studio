# Meend — Asset Swap & Launch Checklist

Everything is wired so replacing placeholders with real studio audio, portraits, copy, and contact details takes no layout rewrites. Follow this checklist before public launch.

---

## 1. Studio Identity, Contact & Domain

- **`src/data/site.ts`** — Confirm dedicated Meend Studio `email`, `instagram`, and `whatsapp` handles/URLs (currently placeholders; city is set to `'Mumbai'`).
- **`astro.config.mjs`** — Update default `site` if deploying to a custom domain instead of GitHub Pages (GitHub Pages overrides `SITE_URL` and `BASE_PATH` inside `.github/workflows/deploy-pages.yml`).
- **`public/robots.txt`** — Update `Sitemap:` URL to match your final live domain.
- **`src/lib/inquiry.ts`** — Wire `submitInquiryStub` to a real form backend (Astro Server Action, Resend, Postmark, or Formspree) so `/book` sends real emails.

---

## 2. Real Audio Exports & Peak Generation

Drop real track exports and synced stems into **`public/media/tracks/`** (see [`public/media/tracks/README.md`](public/media/tracks/README.md)). Put rescore project video/cues/stems in **`public/media/projects/<folder>/`**.

Once every track JSON and `src/components/audio/AudioRail.tsx` (studio reel) points to real audio files, you can remove `public/media/test-audio/`.

### Audio Export Specs
- **Format:** MP3 at **192 kbps** (CBR or VBR, 44.1 kHz stereo).
- **Loudness:** Normalized to **-14 LUFS integrated**, true peak ceiling **-1.0 dBTP**.
- **Excerpt length:** **30–60 seconds** for track previews; **15–45 seconds** for the studio reel.
- **Fades:** **150 ms** fade-in and **300 ms** tail fade-out on excerpts.
- **A/B & Stem sync rule:** `sketchClip` / `finalClip` and all stems must start on the exact same frame and share identical duration.

### Regenerate 80-Bar Waveform Peaks
`.wav` decodes natively with zero dependencies; `.mp3`/`.flac`/`.m4a`/`.ogg` require `ffmpeg` on `PATH`:

```bash
node scripts/generate-peaks.mjs
```

Or target one file:

```bash
node scripts/generate-peaks.mjs public/media/tracks/my-track.mp3
```

Then register any new peak JSON filename inside **`src/data/peaks/index.ts`**.

---

## 3. Cover Artwork & Founder Portraits

Drop images into **`public/media/art/`** (or `public/media/projects/<folder>/` for rescores).

### Image Export Specs
- **Format:** **WebP** or **AVIF** (`quality: 80–85`, target **< 250 KB** each).
- **Founder portraits (`/studio`):** **4:5 portrait crop** (minimum `900×1125 px`).
- **Track cover sleeves (`/work`, `/work/[slug]`):** **1:1 square crop** (minimum `1000×1000 px`).
- **Social share card (`public/og-card.svg`):** Export a `1200×630` PNG as `public/og-card.png` for WhatsApp / Instagram / X preview compatibility and update `ogImage` in `src/layouts/BaseLayout.astro`.

---

## 4. Content Collections (`src/content/`)

See [`src/content/README.md`](src/content/README.md) for full schemas and examples:

- **`src/content/founders/mrigank-singh.json`** — Add portrait photo when ready.
- **`src/content/founders/darsh-obhan.json`** — Replace placeholder bio (`<= 70 words`), add portrait photo, and replace placeholder Instagram URL.
- **`src/content/tracks/*.json`** — Replace temporary `audioClip` / `peaksJson` pointers with real exports, and fill optional `bpm` / `keyOrMood` / `duration` / `year` where currently omitted.
- **`src/content/projects/*.json`** — Replace placeholder `evangelion-rescore` and `doom-rescore` items with real cue exports, artwork, and `status` (`"wip"` or `"released"`).

---

## 5. Pre-Launch Verification

```bash
npm run audio:peaks
npm run build
```

Confirm `astro check` reports **0 errors, 0 warnings, 0 hints**, spot-check routes with `npm run preview`, and push to `main` to deploy via `.github/workflows/deploy-pages.yml`.
