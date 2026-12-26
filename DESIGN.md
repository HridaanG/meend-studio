---
name: Meend
description: Midnight Raga dual-room design system for a two-producer music production studio.
colors:
  control-bg: "#0B1020"
  control-surface: "#121930"
  control-ink: "#F2ECE1"
  control-muted: "#8C96B4"
  control-accent: "#E09F3E"
  control-accent-bright: "#F4C16D"
  control-shimmer: "#1B5E63"
  control-border: "rgba(242, 236, 225, 0.12)"
  live-bg: "#F3EDE2"
  live-surface: "#E9E0D1"
  live-ink: "#10172B"
  live-muted: "#5A627A"
  live-accent: "#B36F18"
  live-accent-bright: "#D18A2E"
  live-shimmer: "#1B5E63"
  live-border: "rgba(16, 23, 43, 0.12)"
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

# Design System: Meend ("Midnight Raga")

## Overview

**Creative North Star: "Midnight Raga — Two Rooms, Four Strings"**

Meend shifts between two tactile listening surfaces inspired by late-night Indian classical acoustics. **Control Room** (`[data-room="control"]`) pairs deep midnight indigo (`#0B1020`, elevated `#121930`) with warm chalk ink and golden amber (`#E09F3E` / `#F4C16D`), accented sparingly by peacock teal shimmer (`#1B5E63`). **Live Room** (`[data-room="live"]`) answers with unbleached rag paper (`#F3EDE2`, elevated `#E9E0D1`), deep indigo ink (`#10172B`), and burnished amber (`#B36F18` / `#D18A2E`).

Navigation is decoupled clearly: the pinned frosted-indigo top header owns route links (`Home`, `Work`, `Studio`, `Book`) with a warm-amber Bhatkhande slur arc gliding beneath the active link, while the right-edge **4-string sitar rail** visualizes section progress and fires the golden *meend* slide arc on route changes.

## Colors

### Control Room (`[data-room="control"]`, default)
- **Midnight Indigo** (`#0B1020`): Primary dark listening canvas and photo shadow anchor.
- **Deep Indigo Surface** (`#121930`): Elevated panels, audio rail, and subtle tonal contrast.
- **Warm Chalk** (`#F2ECE1`): Primary reading ink (~16.4:1 contrast).
- **Twilight Slate** (`#8C96B4`): Secondary metadata and muted captions (~6.1:1 contrast).
- **Warm Amber** (`#E09F3E`): Primary accent for active links, slur arcs, origin tags, and playheads (~8.5:1 contrast).
- **Pale Gold** (`#F4C16D`): Luminous highlight for the sitar golden bead, glow, and focus rings (~11.8:1 contrast).
- **Peacock Shimmer** (`#1B5E63`): Rare atmospheric tint in deepest shadows and visual artwork.
- **Indigo Rule** (`rgba(242, 236, 225, 0.12)`): Hairline structural dividers.

### Live Room (`[data-room="live"]`)
- **Rag Paper** (`#F3EDE2`): Primary light canvas.
- **Warm Stone Surface** (`#E9E0D1`): Elevated light panels and subtle banding.
- **Deep Indigo Ink** (`#10172B`): Primary reading ink (~15.5:1 contrast).
- **Slate Mute** (`#5A627A`): Secondary metadata (~5.2:1 contrast).
- **Burnished Amber** (`#B36F18`) & **Bright Amber** (`#D18A2E`): Large display accents, underlines, and structural arcs. Keep small body text in Deep Indigo Ink (`#10172B`) or Slate Mute (`#5A627A`).
- **Peacock Shimmer** (`#1B5E63`): Subtle secondary art accent.
- **Paper Rule** (`rgba(16, 23, 43, 0.12)`): Hairline structural dividers.

## Typography

**Display / Body / Mono Fonts:** `Instrument Serif` (upright + italic), `Inter` (400/500/600), and `IBM Plex Mono` (400/500 with `font-variant-numeric: tabular-nums`).

- **Display** (`Instrument Serif`, 400, `clamp(3.2rem, 7.5vw, 7rem)`, line-height `0.95`, tracking `-0.025em`): Hero statements.
- **Headings** (`Instrument Serif`, 400, `text-wrap: balance`): Section headers and track titles.
- **Body** (`Inter`, 400, `1rem`, line-height `1.62`, `text-wrap: pretty`, measure `66ch`).
- **Metadata / Mono** (`IBM Plex Mono`, 400/500, `0.75rem`, tabular numerals): Timestamps, BPM, years, indices, and status markers.

## Layout & Elevation

- Flat acoustic hierarchy: tonal surface shifts (`--bg` / `--surface`), hairline rules (`--border`), and frosted-indigo chrome (`backdrop-filter: blur(12px)`).
- Pinned header owns primary navigation (`meend` left, `Home / Work / Studio / Book` right with animated Bhatkhande slur arc).
- Right-edge 4-string metallic sitar rail (vertical on desktop `>= 768px`, slim horizontal golden-slide strip under the header on mobile `< 768px`).
- Corner `AmbientCornerWidget` anchored bottom-left (never collides with the main `AudioRail`).

## Motion & Media

- Weighted string-tension easing: `--ease-meend: cubic-bezier(0.22, 1, 0.36, 1)`.
- Snappy chrome polarity flip (`--duration-room: 240ms`) prevents foreground ink from stalling at mid-gray during room transitions.
- Traveling peacock feather (`MeendTraveler.astro`) runs purely on GPU-composited `transform: translate3d(...)` and `opacity` with damped `rAF` lerp (`0.08`) inside a fixed `pointer-events: none` layer on Home only.
- `.meend-photo` harmonizes photography with deep indigo shadows (`#0B1020` / `#10172B`) and warm amber highlights (`#E09F3E` / `#D18A2E`).

## Do's and Don'ts

- **Do** use semantic CSS variables (`--bg`, `--surface`, `--ink`, `--muted`, `--accent`, `--accent-bright`, `--shimmer`, `--border`).
- **Do** respect `prefers-reduced-motion: reduce` globally and keep ambient audio strictly opt-in (zero autoplay).
- **Don't** place text inside generated artwork or reintroduce drop-shadow card kits.
- **Don't** use Burnished Amber (`#B36F18`) for small body copy on Live Room (`#F3EDE2`).
