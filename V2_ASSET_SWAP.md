# Meend — v2 Asset Swap Guide

Everything in v1.0 is wired so replacing placeholders with real studio audio, portraits, copy, and contact details takes no layout rewrites. Follow this checklist in order.

---

## 1. Studio Identity, Contact & Domain

- **`src/data/site.ts`** — Update:
  - `city` (currently `'Mumbai'`), `statusLabel`, `legalName`, `tagline`, `description`
  - `contact` handles and URLs (`email`, `instagram`, `whatsapp`)
  - Optional: rename navigation labels (`Home`, `Work`, `Studio`, `Book`) in `SITE.nav` — updates header, 4-string rail, and mobile bar in one edit.
- **`astro.config.mjs`** — Replace `site: 'https://meend.studio'` with your live domain.
- **`public/robots.txt`** — Update `Sitemap:` URL to match `site`.
- **`src/lib/inquiry.ts`** — Wire `submitInquiryStub` to your chosen form backend (Astro Server Action, Resend, Postmark, or Formspree) so `/book` sends real emails.

---

## 2. Real Audio Exports & Peak Generation

Drop exported audio files into **`public/media/audio/`** (create the folder when adding real assets, and remove `public/media/test-audio/` once replaced).

### Audio Export Specs
- **Format:** MP3 at **192 kbps** (CBR or VBR, 44.1 kHz stereo) — lightweight for mobile headphones and fast Web Audio decode.
- **Loudness:** Normalized to **-14 LUFS integrated**, true peak ceiling **-1.0 dBTP**.
- **Excerpt length:** **30–60 seconds** for track previews; **15–45 seconds** for the studio reel.
- **Fades:** Include **150 ms** gentle fade-in and **300 ms** tail fade-out on excerpts so loop ends feel natural.
- **A/B & Stem sync rule:**
  - `sketchClip` and `finalClip` MUST start on the exact same bar/sample frame and share identical total duration.
  - All 4 stems (`Rhythm`, `Harmony`, `Texture`, `Lead`) MUST share identical start frame and length so solo/mute stays phase-locked.

### Regenerate 80-Bar Waveform Peaks
After placing your audio files (requires `ffmpeg` on `PATH` for `.mp3`/`.flac`/`.m4a`/`.ogg`; `.wav` works natively with zero dependencies):

```bash
node scripts/generate-peaks.mjs
```

Or target a single file:

```bash
node scripts/generate-peaks.mjs public/media/audio/my-track.mp3
```

Then register any new peak JSON filename inside **`src/data/peaks/index.ts`**.

---

## 3. Cover Artwork & Founder Portraits

Drop images into **`public/media/photos/`**.

### Image Export Specs
- **Format:** **WebP** or **AVIF** (`quality: 80–85`, target **< 250 KB** each).
- **Founder portraits (`/studio`, Home Band 02):** **4:5 portrait crop** (minimum `900×1125 px`). Keep eyes in the upper third.
- **Track cover sleeves (`/work`, `/work/[slug]`):** **1:1 square crop** (minimum `1000×1000 px`).
- **Art direction note:** Wrap real photos in `.meend-photo` (already applied on every portrait and sleeve). It automatically applies warm desaturated duotone grading so mismatched phone/studio lighting reads as one cohesive contact sheet.
- **Social share card (`public/og-card.svg`):** Export a `1200×630` PNG as `public/og-card.png` for maximum WhatsApp / Instagram / X preview compatibility and update `ogImage` in `src/layouts/BaseLayout.astro`.

---

## 4. Content Collections (`src/content/`)

Review **`src/content/NEED-V2.md`** for inline `<!-- NEED: ... -->` reminders, then replace:

- **`src/content/founders/*.json`** — Real co-founder names, roles, bios (`<= 70 words`, schema-enforced), `edgeTag`, `photo` path, and `externalLink`.
- **`src/content/tracks/*.json`** — Real track titles, artists, years, durations, BPM, `keyOrMood`, honest `originTag` (`"catalog" | "study" | "wip"`), `producerCredit`, `roleCredits`, optional `externalUrl`, `linerNote` (`<= 2 sentences`, schema-enforced), `audioClip`, `peaksJson`, `coverImage`, `featured`, and optional `abPair`, `stems`, and `arrangementMap`.
- **`src/content/listening-notes/notes.json`** — Real reference tracks and outbound streaming links.
- **`src/pages/index.astro` (Band 04)** — Replace the placeholder collaborator quote with a real quote from a session, or remove the `<blockquote>` until your first joint release quote exists.

---

## 5. Pre-Launch Verification

```bash
npm run audio:peaks
npm run build
```

Confirm `astro check` reports **0 errors, 0 warnings, 0 hints**, spot-check `/`, `/work`, `/work/[slug]`, `/studio`, and `/book` on desktop and mobile (`npm run preview`), then deploy to Vercel, Cloudflare Pages, or Netlify (standard static preset: build command `npm run build`, output directory `dist`).
