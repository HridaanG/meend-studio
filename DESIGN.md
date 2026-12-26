---
name: Meend
description: Dual-room editorial design system for a two-producer music production studio.
colors:
  control-bg: "#141311"
  control-ink: "#ECE8DF"
  control-muted: "#8E887E"
  control-accent: "#C2A26D"
  control-border: "rgba(236, 232, 223, 0.12)"
  live-bg: "#EFEBE2"
  live-ink: "#171614"
  live-muted: "#6E685F"
  live-accent: "#8C6B37"
  live-border: "rgba(23, 22, 20, 0.12)"
typography:
  display:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(3rem, 7.2vw, 6rem)"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.025em"
  h1:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(2.25rem, 4.5vw, 3.75rem)"
    fontWeight: 400
    lineHeight: 1.12
    letterSpacing: "-0.025em"
  h2:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(1.75rem, 3vw, 2.5rem)"
    fontWeight: 400
    lineHeight: 1.12
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.62
    letterSpacing: "-0.005em"
  mono:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "0.04em"
rounded:
  none: "0px"
  sm: "2px"
  md: "4px"
  pill: "9999px"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "2rem"
  section: "4rem"
components:
  photo-frame:
    backgroundColor: "{colors.control-bg}"
    rounded: "{rounded.sm}"
  origin-tag:
    textColor: "{colors.control-accent}"
    typography: "{typography.mono}"
    rounded: "{rounded.pill}"
    padding: "0.2rem 0.65rem"
---

# Design System: Meend

## Overview

**Creative North Star: "The Two-Room Acoustic Ledger"**

Meend moves between two physical listening spaces rather than a generic light/dark toggle. **Control Room** (`[data-room="control"]`) is the dim, focused desk surface where tracks, liner notes, and late-night mixes sit against warm charcoal obsidian and raw brass. **Live Room** (`[data-room="live"]`) is the daylight paper surface where context, studio philosophy, and portraits breathe against unbleached rag stock and burnished bronze.

Every surface stays flat, quiet, and materially grounded with a 2% pure-CSS tactile film-grain overlay, weighted glide motion (`--ease-meend`), and warm desaturated duotone photo grading (`.meend-photo`) so mismatched v2 photography reads as one deliberate contact sheet. There are no glossy cards, no physical gear racks, no spring bounce, and no decorative UI chrome.

**Key Characteristics:**
- Dual named room surfaces via `[data-room="control"]` and `[data-room="live"]`
- High-contrast editorial serif (`Instrument Serif`, upright + italic) paired with utilitarian `Inter` and tabular `IBM Plex Mono`
- Hairline structural rules (`0.12` alpha) instead of drop shadows
- Weighted, non-bouncing glide curve (`--ease-meend: cubic-bezier(0.22, 1, 0.36, 1)`)
- Built-in `.meend-photo` duotone grading utility for automatic v2 photo cohesion

## Colors

A restrained acoustic palette pairing warm charcoal and raw brass with unbleached paper and burnished bronze.

### Control Room (`[data-room="control"]`, default)
- **Obsidian Felt** (`#141311`): Primary dark canvas and photo shadow anchor.
- **Warm Chalk** (`#ECE8DF`): Primary reading ink (~15.4:1 contrast on `#141311`).
- **Tarnished Ash** (`#8E887E`): Secondary metadata and muted captions (~5.3:1 contrast).
- **Raw Brass** (`#C2A26D`): Primary accent for active links, focus rings, origin markers, and hairline highlights (~7.6:1 contrast).
- **Studio Rule** (`rgba(236, 232, 223, 0.12)`): Hairline structural dividers and subtle borders.

### Live Room (`[data-room="live"]`)
- **Rag Paper** (`#EFEBE2`): Primary light canvas.
- **Carbon Ink** (`#171614`): Primary reading ink (~15.3:1 contrast on `#EFEBE2`).
- **Graphite Mute** (`#6E685F`): Secondary metadata and muted captions (~4.8:1 contrast).
- **Burnished Bronze** (`#8C6B37`): Primary accent for focus rings, underlines, large display accents, and UI borders (~4.1:1 contrast on `#EFEBE2`).
- **Paper Rule** (`rgba(23, 22, 20, 0.12)`): Hairline structural dividers and subtle borders.

### Named Rules
**The Two-Room Semantic Rule.** Never hardcode hex values inside components; always reference `--bg`, `--ink`, `--muted`, `--accent`, and `--border` so every block transitions effortlessly between `[data-room="control"]` and `[data-room="live"]`.

**The Bronze Contrast Rule.** On Live Room surfaces (`#EFEBE2`), Burnished Bronze (`#8C6B37`) sits at ~4.1:1 — use it for large text, borders, rules, focus outlines, and underlined links, while keeping small body copy in Carbon Ink (`#171614`) or Graphite Mute (`#6E685F`).

## Typography

**Display / Body / Mono Fonts:** `Instrument Serif` (upright + italic, self-hosted via `@fontsource/instrument-serif`), `Inter` (400/500/600 via `@fontsource/inter`), and `IBM Plex Mono` (400/500 via `@fontsource/ibm-plex-mono`).

- **Display** (`Instrument Serif`, 400, `clamp(3rem, 7.2vw, 6rem)`, line-height `1.02`, tracking `-0.025em`): Hero statements and studio wordmark.
- **Headings** (`Instrument Serif`, 400, `h1` `clamp(2.25rem, 4.5vw, 3.75rem)`, `h2` `clamp(1.75rem, 3vw, 2.5rem)`, line-height `1.12`): Section headers and track titles; italic reserved for musical nuance, song subtitles, or contrast phrases.
- **Body** (`Inter`, 400, `1rem`, line-height `1.62`, measure `66ch`): Liner notes, founder bios, and readable prose.
- **Metadata / Mono** (`IBM Plex Mono`, 400/500, `0.75rem`, line-height `1.45`, tracking `0.04em`, `font-variant-numeric: tabular-nums`): Strictly reserved for real numeric/index metadata — BPM, duration, year, swara nav index, and origin tags.

### Named Rules
**The Tabular Measurement Rule.** Always apply `.mono` (with `font-variant-numeric: tabular-nums`) to timestamps, BPMs, years, and nav indices so track rows align cleanly like a cue sheet.

## Layout

- Centered reading container (`.meend-container`) capped at `76rem` with fluid horizontal gutters `clamp(1.25rem, 4vw, 3rem)`.
- Body prose capped at `66ch` for comfortable reading across breakpoints.
- Spacing follows a calm 4px/8px-derived scale (`--space-1` `0.25rem` through `--space-24` `6rem`), prioritizing vertical silence between rooms and sections over dense box grids.
- Multi-column sections collapse cleanly to a single column on narrow viewports with zero horizontal overflow.

## Elevation & Depth

No drop shadows and no glassmorphism. Depth is communicated strictly through:
1. Tonal surface shifts between `[data-room="control"]`, `[data-room="live"]`, and `--surface-elevated` (`3.5%` ink wash).
2. Crisp `1px` hairline rules (`--border`).
3. A subtle, fixed `2%` opacity pure-CSS film-grain overlay (`body::before`, `pointer-events: none`).

### Named Rules
**The Flat Acoustics Rule.** Declare separation once — use a hairline rule or a room surface shift, never a `box-shadow` under a border.

## Shapes

Sharp, architectural framing:
- Media frames and placeholder plates: `--radius-sm` (`2px`) or `--radius-none` (`0px`).
- Inline containers / subtle panels: `--radius-md` (`4px`).
- Compact metadata tags (origin tags such as `catalog`, `study`, `wip`): `--radius-pill` (`9999px`).

## Components

- **`.meend-photo` (Signature Media Utility):** Warm desaturated duotone grading wrapper (`position: relative; overflow: hidden; isolation: isolate`) applying grayscale, subtle contrast/sepia shift, and a `soft-light` brass/bronze wash (`--photo-tint`) over `--photo-shadow`. Works cleanly on wrapper containers holding `<img>` and falls back to the tonal filter when applied directly to an `<img>`.
- **Origin Tag (`.origin-tag`):** Compact pill using `.mono` styling to distinguish `catalog`, `study`, and `wip` honesty states with a `1px solid var(--border)` hairline border.
- **Navigation Ledger:** 4-item navigation sourced exclusively from `src/data/site.ts` (`id`, `index`, `swara`, `label`, `href`). Tabular index + swara label anchor the route cleanly without decorative clutter.
- **Links & Focus States:** Thin `1px` underlines offset by `0.22em` transitioning via `--ease-meend` (`180ms`) to `--accent`. Keyboard focus uses a crisp `1.5px solid var(--focus-ring)` outline offset by `3px`.

## Do's and Don'ts

### Do:
- **Do** use `--ease-meend: cubic-bezier(0.22, 1, 0.36, 1)` for every transition so UI movement glides like string tension.
- **Do** wrap real v2 photography and portraits inside `.meend-photo` so disparate lighting and color temperatures unify automatically.
- **Do** respect `prefers-reduced-motion: reduce` globally (already enforced in `src/styles/global.css`).
- **Do** keep tabular numerals on all duration, BPM, year, and index columns.
- **Do** label tracks honestly as `catalog`, `study`, or `wip`.

### Don't:
- **Don't** add spring/bounce easing curves, scattered scroll fades, or decorative animations.
- **Don't** hardcode room colors outside `src/styles/tokens.css`.
- **Don't** use `IBM Plex Mono` for long prose or decorative eyebrows above headings.
- **Don't** introduce drop shadows, rounded SaaS card kits, Three.js, React, GSAP, or UI component libraries.
- **Don't** use Burnished Bronze (`#8C6B37`) for small body copy on Live Room (`#EFEBE2`) surfaces.
