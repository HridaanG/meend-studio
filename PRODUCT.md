# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Astro 7 (TypeScript, static output, zero-JS by default) with `@astrojs/preact` registered strictly for the future interactive audio player island. No React, Three.js, UI component libraries, or GSAP.

## Users

- **Primary:** Independent vocalists, songwriters, filmmakers, and emerging artists evaluating whether to trust a small two-producer studio with an unreleased song or score.
- **Secondary:** Collaborators, A&R listeners, and peers sampling solo catalog work, sonic sketches, and shared taste references before reaching out.

## Product Purpose

Give **Meend** a credible, honest online room that earns artist trust without inflating its track record. Success in v1 means a visitor can listen to real sonic craft across solo catalog tracks, university-room sketches, and in-progress sessions, understand each co-founder's complementary ear, and book or start a conversation cleanly.

## Positioning

A boutique two-producer studio pairing one seasoned producer's released solo catalog with one university-based producer's restless sketch practice — **no joint studio releases yet, no physical gear showcase**. The credibility comes from audible musical judgment, honest origin labeling (`catalog` / `study` / `wip`), and transparent liner notes rather than rack-unit photos or borrowed credits.

## Operating Context

Visitors arrive via Instagram, WhatsApp shares, word of mouth, or direct streaming links — often on mobile headphones late at night or laptop speakers between sessions. The site must present metadata, roles, credits, and future audio playback (`abPair`, `stems`, `arrangementMap`) clearly in one calm place.

## Capabilities and Constraints

- Static-first Astro architecture with zero JavaScript shipped by default; Preact island reserved exclusively for the future audio engine.
- Single source of truth for studio identity, contact placeholders, and the 4 swara-indexed navigation items in `src/data/site.ts`.
- Typed Astro Content Collections (`tracks`, `founders`, `listeningNotes`) in `src/content.config.ts` so v2 is dropping in real files and media without refactoring templates.
- **Open / Placeholder decisions (replace in v2):** Studio city (`Pune`), contact handles/URLs, founder names/bios/photos, track audio clips and peak JSON files, and real cover artwork.

## Brand Commitments

- **Name:** Meend (referring to the continuous glide between musical notes).
- **Voice:** Restrained, honest, direct, music-literate — never hype-driven or inflated.
- **Explicit anti-claims:** Do not invent joint studio releases, client testimonials, awards, streaming counts, press quotes, or physical hardware racks.

## Evidence on Hand

- Seeded placeholder content in `src/content/` (6 tracks across `catalog` / `study` / `wip`, 2 founders, 4 listening notes) and clean geometric SVG placeholders in `public/media/placeholders/`.
- **Absent (do not fabricate):** Real audio `.mp3` clips, waveform `peaks.json` files, studio photography, founder portraits, and verified streaming URLs.

## Product Principles

1. **Honesty over scale:** Clearly separate released solo catalog, early studies, and works-in-progress rather than blurring them into fake joint credits.
2. **Ears before gear:** Lead with sound, arrangement structure, and listening taste instead of studio equipment photos.
3. **One-edit maintainability:** Keep studio identity and navigation centralized in `src/data/site.ts`, and keep content strictly schema-validated in `src/content.config.ts`.
4. **Zero-bloat performance:** Ship static HTML/CSS by default and reserve client JavaScript strictly for real audio interactivity.
5. **Cohesive art direction for future media:** Provide built-in photo grading rules so real v2 portraits and cover photos unify automatically.

## Accessibility & Inclusion

- Semantic HTML landmarks, keyboard-visible focus states, tabular numerals on duration/BPM metadata, `prefers-reduced-motion` support, and WCAG contrast awareness across both dark and light room surfaces (see `DESIGN.md` for bronze accent pairing note on light surfaces).
