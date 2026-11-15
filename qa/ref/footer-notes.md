# Live footer study — https://pamidordesign.co/ (pamidordesign.co)

Measured from the live site's compiled CSS + markup (viewed at 1920x1080 /
1440x900 / 390x844). Because the site defines everything in px-units, all
values below derive from the exact formulas used on the live site; pixel
heights are computed with those formulas at each width.

## Scale unit (--px)
- Default `:root`: `--px: clamp(1px, min(100vw / 1728, 100vh / 680), 1.6px)`
- Home page (`data-canvas="home"`):
  `--px: clamp(1px, 0.825 * min(100vw / 1728, 100vh / 680), 1.32px)`
- Values:
  - 1920x1080 → 0.9167px
  - 1440x900  → 0.6875px
  - 390x844   → 1px (clamp floor)

## Container / padding
- max-w-canvas = `calc(1440 * var(--px))`
- Horizontal padding: mobile `24px` (px-6), sm `40px` (sm:px-10),
  lg `64px` (lg:px-margin)
- Content width = canvas − 2×padding

## Colors (computed)
- Footer bg (`bg-night`): `rgb(13 13 11)`
- Text: `#ffffff`
- Divider (`bg-white/10`): `rgba(255,255,255,0.10)` (1px)
- Accent (`text-accent`, hover): `rgb(209 36 36)` — loud red. Build uses warm
  sand `#d9c7a8` instead (per task instruction; kept in `--footer-accent`).
- p: `rgb(191 186 178)` on dark sections; footer text uses white explicitly.

## Type
- Body: `letter-spacing:.01em`, `font-size: clamp(.9375rem,1.111vw,1rem)`,
  line-height 1.55; fonts: Funnel Display (display) + Archivo (sans).
- `text-body-lg` (links, email, copyright):
  font-size `clamp(1.0625rem, 1.25vw, 1.125rem)` (~17–18px),
  line-height 1.5, letter-spacing -0.01em.
- `text-subhead` (tagline): font-size `clamp(1.3125rem, 2.778vw, 2.5rem)`
  (21px → 40px), line-height 1.2, letter-spacing -0.015em, uppercase + medium.

## Part heights (formula → px)
| part | formula | 1920 | 1440 | 390 |
| --- | --- | --- | --- | --- |
| divider | 1px | 1 | 1 | 1 |
| top padding | 64px / 104*--px | 95.3 | 71.5 | 64 |
| wordmark | contentWidth * 118/1371 | 102.6 | 74.1 | 29.4 |
| gap to info row | 48px / 72*--px | 66 | 49.5 | 48 |
| info row | max(tagline 48, links ~42) | 48 | 48 | ~105 (stacked) |
| gap to bottom row | 48px / 60*--px | 55 | 41.25 | 48 |
| bottom row | body-lg 27px | 27 | 27 | 25.5 |
| bottom padding | 32px / 24*--px | 22 | 16.5 | 32 |
| **total** | | **≈417** | **≈329** | **≈353** |

## Wordmark
- SVG image `wordmark-pamidor-studio.svg`, width=1371 height=118 →
  aspect ≈ 11.62:1 (height ≈ 8.6% of width), full content width, `h-auto w-full`.
- Letterforms: geometric sans, uppercase, tight tracking (close to Funnel
  Display / Archivo family).
- Fitted to full content width; ink edges touch the container edges.

## Behaviors
- Letter hover (`data-hw`): each char is a span with
  `--hwi: <index>` and `data-ch="<letter>"`; hidden `sr-only` text for a11y.
  Hover triggers `hw-sweep` (0.4s, both, delay `--hwi * 16ms`):
  0% base color → 45% `--wave-flash` (accent red). Links also color-shift to
  accent via `hover:text-accent` (0.2s transition). Reversible on leave.
  Runs only under `(hover:hover)` + no-preference.
- Social icons: 40×40 (48×48 on coarse pointers) hit areas, 20×20 icon,
  white → accent, 0.2s color transition. Outer `-mx-10px-units`.
- Reveal: outer wrapper `clip-path: inset(0%)` + `will-change: clip-path` —
  JS-driven curtain reveal as the footer enters the viewport (no CSS
  keyframe found). Our build replicates with an IntersectionObserver +
  clip-path inset transition (no ScrollTrigger/Lenis dependency).
- Custom cursor: `data-cursor-invert="true"` — this project's cursor has no
  invert mode, so it is skipped.
- Bottom row: `© 2026 STUDIO. All rights reserved.` left,
  "Designed and built …" right, one row at lg, stacked on mobile.
