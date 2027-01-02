# Editing Content (`src/content/`)

Astro loads every `*.json` file in `tracks/`, `projects/`, and `founders/` using the schema in `src/content.config.ts`. This `README.md` is safely ignored by the loader.

---

## 1. Add or Edit a Track (`tracks/*.json`)

Create or edit a JSON file inside `src/content/tracks/`. The filename (without `.json`) becomes its URL: `/work/<filename>`.

```json
{
  "title": "Track Title",
  "artist": "Mrigank",
  "year": 2026,
  "duration": "3:12",
  "bpm": 96,
  "keyOrMood": "D minor",
  "originTag": "catalog",
  "category": "Progressive Metal",
  "producerCredit": "Mrigank Singh",
  "roleCredits": ["Production", "Mixing", "Guitar"],
  "externalUrl": "https://mrigank.bandcamp.com/track/example",
  "linerNote": "Up to two short sentences describing the track.",
  "audioClip": "/media/tracks/my-track.mp3",
  "peaksJson": "/src/data/peaks/my-track.json",
  "featured": true
}
```

- `originTag` must be `"catalog"`, `"study"`, or `"wip"`.
- `year`, `duration` (`m:ss`), `bpm` (`40–220`), `keyOrMood`, `category`, `externalUrl`, `coverImage`, `abPair`, `stems`, and `arrangementMap` are all optional.
- `linerNote` must be **2 sentences or fewer**.
- After dropping a real audio file in `public/media/tracks/`, run `npm run audio:peaks` and register the generated JSON inside `src/data/peaks/index.ts`.

---

## 2. Add a New Themed Project Folder (`projects/*.json`)

1. Copy `evangelion-rescore.json` or `doom-rescore.json` to a new file (e.g. `akira-rescore.json`). Its page becomes `/work/projects/akira-rescore`.
2. Update `title`, `folder`, `category`, `status` (`"placeholder" | "wip" | "released"`), `summary` (max 2 sentences), `roles`, `mediaFolder` (`"/media/projects/akira-rescore/"`), `order`, and `items`.
3. Tweak the `theme` hex codes to give the folder its own visual world:

```json
"theme": {
  "bg": "#120d1a",
  "surface": "#1c1429",
  "ink": "#ede8f5",
  "muted": "#a99ec0",
  "accent": "#7ee081",
  "accentSecondary": "#f5a623",
  "rule": "rgba(237, 232, 245, 0.14)",
  "tagLabel": "EVA-01 PALETTE"
}
```

4. Drop the project's video, cover image, cues, and optional stems into `public/media/projects/<folder>/`.
5. Optional: add `abPair` (`sketchClip` + `finalClip`) or `stems` (array of `{ label, clip }`) to enable the interactive A/B toggle and stem solo bar on the project page.

---

## 3. Edit Founder Bios (`founders/*.json`)

Edit `src/content/founders/mrigank-singh.json` or `src/content/founders/darsh-obhan.json`:

- `name`, `role`, `edgeTag`, `externalLink`, `order` (display order on `/studio`), and optional `photo`.
- `bio` must be **70 words or fewer**.
