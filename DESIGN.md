---
name: Meend
description: Tactile Khadi Paper & Ebony acoustic editorial design system for an independent two-producer music studio.
colors:
  paper-bg: "#F2EDE3"
  paper-surface: "#E8E1D3"
  paper-ink: "#191715"
  paper-muted: "#6B655D"
  paper-rule: "rgba(25, 23, 21, 0.14)"
  paper-accent: "#144D53"
  paper-brass: "#B58432"
  ebony-bg: "#161412"
  ebony-surface: "#1F1C19"
  ebony-ink: "#F0EAE0"
  ebony-muted: "#9A9287"
  ebony-rule: "rgba(240, 234, 224, 0.14)"
  ebony-accent: "#2C7A82"
  ebony-brass: "#DBA94E"
typography:
  display:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(3.4rem, 7.8vw, 7rem)"
    fontWeight: 400
    lineHeight: 0.94
    letterSpacing: "-0.025em"
  h1:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(2.5rem, 4.8vw, 4.25rem)"
    fontWeight: 400
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  h2:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontSize: "clamp(1.9rem, 3.2vw, 2.75rem)"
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
  containerMax: "1240px"
  gutter: "clamp(24px, 5vw, 64px)"
  bandPadY: "clamp(88px, 10vw, 148px)"
  railClearanceDesktop: "72px"
---

# Design System: Meend (Khadi Paper, Ebony, Peacock Ink & Brass)

## Creative Guardrail

Meend is an authentic, warm, tactile, independent music production studio — referencing the quiet print restraint of labels like **ECM Records** and **Erased Tapes**.

- Zero AI/tech/cyber aesthetic, zero sci-fi or anime theming across the site.
- Zero raw AI-generated photos or banners in v1: typography, generous whitespace, hairline rules (`1px solid var(--rule)`), and real interactive audio controls carry the experience cleanly until real studio photography arrives in v2.
- Flat depth model: no drop shadows, no glow halos, no glassmorphism, no pill buttons (`border-radius: 9999px` is banned everywhere except the circular NCS canvas visualizer disc).

## Direction Contract

- **THESIS:** A quiet liner-note studio website built like an unbleached paper record sleeve opening into an ebony listening room.
- **OWN-WORLD:** Khadi paper (`#F2EDE3`), aged ebony wood (`#161412`), deep peacock ink (`#144D53`), and burnished instrument brass (`#B58432` / `#DBA94E`).
- **FIRST VIEWPORT:** Monumental `Instrument Serif` headline on Khadi paper, short single-sentence positioning, architectural `2px` reel control and underlined link, zero hero banner image.
- **STATES & A11Y:** Semantic HTML5 landmarks, WCAG AA contrast across both surfaces, keyboard focus outlines (`--focus-ring`), `prefers-reduced-motion` honored, `>= 44px` mobile touch targets.
- **SEO & GEO:** Clean `<title>`, meta description, canonical URL, OpenGraph card in Khadi/Ebony palette, sitemap XML.
- **FINISH:** Zero slop tells, `1240px` container, `clamp(24px, 5vw, 64px)` outer gutters, `72px` desktop rail clearance, `clamp(88px, 10vw, 148px)` vertical band rhythm.

## Colors

### Primary Light Surface (`[data-room="paper"]`, default Hero & editorial bands)
- `--bg`: `#F2EDE3` (Khadi Paper)
- `--surface`: `#E8E1D3` (Warm Stone)
- `--ink`: `#191715` (Ebony Ink)
- `--muted`: `#6B655D` (Aged Slate — ~5.1:1 on `#F2EDE3`)
- `--rule`: `rgba(25, 23, 21, 0.14)` (Hairline divider)
- `--accent`: `#144D53` (Deep Peacock Teal — ~8.1:1 on `#F2EDE3`)
- `--brass`: `#B58432` (Burnished Brass — graphical accents, rules, large emphasis only)

### Dark Acoustic Surface (`[data-room="ebony"]`, selective listening & ledger bands)
- `--bg`: `#161412` (Ebony Wood)
- `--surface`: `#1F1C19` (Charcoal Room)
- `--ink`: `#F0EAE0` (Unbleached Chalk)
- `--muted`: `#9A9287` (Warm Ash — ~6.1:1 on `#161412`)
- `--rule`: `rgba(240, 234, 224, 0.14)` (Hairline divider)
- `--accent`: `#2C7A82` (Peacock Teal — spectrum, controls, graphical accents)
- `--brass`: `#DBA94E` (Warm Brass — ~8.2:1 on `#161412`)

## Typography

- **Display** (`Instrument Serif`, 400): `clamp(3.4rem, 7.8vw, 7rem)`, `line-height: 0.94`, `letter-spacing: -0.025em`.
- **Body** (`Inter`, 400/500/600): `16px`, `line-height: 1.62`, `max-width: 58ch`.
- **Metadata / Controls** (`IBM Plex Mono`, 400/500, `tabular-nums`): `11px–12px` for credits, BPM, durations, dates, and uppercase `0.11em` architectural buttons.

## Graphic Language & Motif Inventory

1. **4-string sitar rail (`FourStringRail.astro`)** — subtle warm ebony fretboard edge (`rgba(25, 23, 21, 0.08)` / `rgba(240, 234, 224, 0.08)` hairline rail) with burnished brass strings (`#B58432` / `#DBA94E`) and solid golden slide bead. Zero glow filters.
2. **Bhatkhande slur arc** — thin curved active navigation indicator in the top header and waveform progress marker.
3. **Circular NCS canvas visualizer (`AmbientCornerWidget.tsx`)** — ebony center disc (`#161412`) with peacock teal (`#2C7A82` / `#144D53`) and warm brass (`#DBA94E` / `#B58432`) radial spectrum ticks driven by Web Audio `AnalyserNode` when ambient sound is enabled. Strictly opt-in (zero autoplay).
4. **Hairline rules** — `1px solid var(--rule)` separating bands, ledger rows, credit definitions, and footer columns.

## Do's and Don'ts

- **Do** use crisp `2px` architectural buttons (`1px solid var(--ink)`, uppercase `IBM Plex Mono` `11px`, `letter-spacing: 0.11em`, solid inversion on hover) or bare underlined editorial links with `→`.
- **Do** keep Evangelion — Sound Rescore strictly as one understated entry inside `/work` (`originTag: "wip"`).
- **Don't** use pill buttons, floating cards, drop shadows, glassmorphism, glow filters, or decorative gradients.
- **Don't** use `--brass` (`#B58432`) for small body copy on Khadi Paper (`#F2EDE3`).
