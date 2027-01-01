---
name: Meend
description: Dark-first "Signal Coral on Ember Pine" design system for a two-producer music production studio.
colors:
  bg: "#081c1f"
  surface: "#12313a"
  ink: "#e0dccb"
  muted: "#97b3ad"
  rule: "rgba(224, 220, 203, 0.14)"
  secondary: "#7fb5a8"
  gold: "#ffc857"
  accent: "#ff4f5e"
typography:
  display:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(3.3rem, 7.6vw, 6.8rem)"
    fontWeight: 400
    lineHeight: 0.94
    letterSpacing: "-0.025em"
  h1:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(2.4rem, 4.6vw, 4rem)"
    fontWeight: 400
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  h2:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(1.85rem, 3.1vw, 2.75rem)"
    fontWeight: 400
    lineHeight: 1.08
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
  circle: "50%"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "2rem"
  section: "5rem"
---

# Design System: Meend ("Signal Coral on Ember Pine")

## Overview

A unified, tactile **100% dark-first** studio system built around deep Ember Pine (`#081c1f`), elevated Ember Pine surfaces (`#12313a`), Warm Bone ink (`#e0dccb`), Mint telemetry (`#7fb5a8`), Gold status cues (`#ffc857`), and Signal Coral emphasis (`#ff4f5e`).

Every screen avoids glowing SaaS cards, heavy drop shadows, and generic stock imagery — leaning on crisp `1px` architectural hairlines (`rgba(224, 220, 203, 0.14)`), deliberate editorial serif contrast, custom studio vector schematics, and a hardware-inspired **dB meter scrollbar**.

## Colors

- **Ember Pine** (`#081c1f`): Primary page ground (75%+ of viewport), center disc of circular audio visualizer.
- **Elevated Ember Pine** (`#12313a`): Alternating Home bands, subtle panels, header tint, inputs.
- **Warm Bone** (`#e0dccb`): Primary headlines and body copy (~13.1:1 on `#081c1f`, ~10.1:1 on `#12313a`).
- **Muted Mint-Grey** (`#97b3ad`): Secondary copy and captions (~7.6:1 on `#081c1f`, ~5.9:1 on `#12313a`).
- **Hairline Rule** (`rgba(224, 220, 203, 0.14)`): `1px` architectural dividers.
- **Mint** (`#7fb5a8`): Technical monospace metadata, timecodes, nominal dB zone.
- **Gold** (`#ffc857`): Status badges (`NOW BOOKING`), active tags, hot dB zone.
- **Signal Coral** (`#ff4f5e`): Primary CTAs (paired with `#081c1f` ink), italic serif emphasis, peak/clip dB zone.

## Typography

- **Display / Headings:** `Instrument Serif` (upright + italic, `text-wrap: balance`).
- **Body:** `Inter` (`400/500/600`, `text-wrap: pretty`, measure `60ch`).
- **Metadata / Telemetry:** `IBM Plex Mono` (`400/500`, `font-variant-numeric: tabular-nums`).

## Global Shell

- **Top Header:** Pinned translucent Ember Pine (`backdrop-filter: blur(12px)`), lowercase `meend` wordmark left, `Home / Work / Studio / Book` right with sharp `#ff4f5e` active underline indicator.
- **dB Meter Rail (`DbMeterRail.astro`):** Fixed `32px` right-edge rail cloned structurally from the studio reference — `DB` header, `0dB..-∞` linear hairline ticks, `4px` Mint → Gold → Signal Coral fill bar, `2px` Coral leading needle, and tabular Mint percentage readout. Collapses to a slim `4px` top progress strip on mobile (`< 768px`).
- **ASCII Footer (`SiteFooter.astro`):** Monospace `MEEND` ASCII wordmark + Unicode waveform telemetry inside `<pre aria-hidden="true">` with a dedicated compact mobile variant, architectural nav/contact/telemetry grid, live IST clock, and smooth `↑ Top` button.
- **Circular Audio Visualizer (`AmbientCornerWidget.tsx`):** Bottom-left Ember Pine disc (`#081c1f`) with Mint / Gold / Signal Coral radial spectrum ticks.

## Do's and Don'ts

- **Do** keep native scrolling intact (zero wheel-hijacking).
- **Do** pair `#ff4f5e` solid buttons with `#081c1f` ink for AA+ contrast.
- **Don't** reintroduce light/paper alternating bands or drop-shadow card kits.
- **Don't** allow decorative ASCII art to overflow horizontally on mobile (`390px`).
