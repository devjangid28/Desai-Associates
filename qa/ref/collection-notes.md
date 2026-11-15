# THE ROOM COLLECTION — reference study notes (#life / rp-index on reposeresidence.com)

Recorded from the live site bundles (ReposeLifestyle chunk + CSS) and from runtime
probes run in headless Chrome with real mouse/wheel/touch events against a faithful
reproduction of the shipped markup + CSS + GSAP logic (live flow is gated behind an
interactive building explorer; the section source, CSS, and behavior are exact).

## 1. Layout (desktop 1920×1080, from shipped CSS + computed styles)

- `.rp-index` section: `min-height:100svh`, `padding:16vh 12vw 12vh`, `position:relative`,
  background `var(--rp-paper)` = `#f0eee6`, color `var(--rp-ink)` = `#303329`.
- `.rp-index-head`: `max-width:min(92vw,1180px)`; the eyebrow, title, lead stack in flow.
- `.rp-index-body`: `display:grid`, `grid-template-columns:minmax(0,42%) minmax(0,1fr)`,
  `align-items:start`, `gap:clamp(2.5rem,5vw,6rem)` (=96px @1920), `margin-top:10vh`.
  Left track = stage (~572px @1920), right track = list (~791px).
- `.rp-index-stage`: `position:sticky; top:18vh`, `aspect-ratio:4/5`,
  `max-height:calc(100svh - 22vh)`, `background:#e4e1d6`, `overflow:hidden`, no border-radius.
  Sticky verified at runtime: stage top stays at 18vh while the list scrolls past; once the
  body's bottom passes it scrolls away with the page. No pin, no spacer.
- `.rp-index-list`: `margin:0;padding:0;list-style:none`.
- Row `.rp-index-row`: `display:grid`, `grid-template-columns:56px minmax(0,1fr) auto`,
  `align-items:baseline`, `column-gap:clamp(14px,1.6vw,28px)`, `padding:clamp(18px,2.4vh,30px) 0`,
  `border-top:1px solid var(--rp-line)` (`#30332940` ≈ rgba(48,51,41,.25)); last row also
  `border-bottom`; `transition:opacity .55s cubic-bezier(.4,0,.2,1)`.
- `.rp-index-foot`: `display:flex; justify-content:space-between; align-items:flex-end; gap:25px; margin-top:7vh`, color `#5c6350`.

## 2. Typography (desktop; uses site tokens `--font-display` / `--font-sans`)

- Eyebrow `.rp-eyebrow`: `font-size:12px`, `line-height:1.4`, `letter-spacing:.12em`,
  `text-transform:uppercase`, flex, `gap:18px`; `<i>` = 45×1px rule `opacity:.5` currentColor.
- `.rp-index-title` (h1): display font, weight 400, `letter-spacing:var(--track-display)` (−.025em,
  ≈ −3.1px @124px), `font-size:clamp(44px,7vw,124px)` (=124px @1920), `line-height:.9`,
  `max-width:17ch`, `margin-top:clamp(1.6rem,3vh,2.6rem)`; `:focus{outline:none}`.
  Lines wrapped in `.rp-clip` (block, `overflow:hidden`, `padding:.03em 0 .1em`, `margin-bottom:-.1em`).
- `.rp-index-lead`: `font-size:var(--type-body)` (16px), `line-height:var(--lh-body)` (1.55),
  `color:#454a3d`, `max-width:52ch`, `margin-top:clamp(1.6rem,3vh,2.4rem)`.
- `.rp-index-num`: sans, 12px, `letter-spacing:.12em` (1.44px), `color:#5c6350`,
  `font-variant-numeric:tabular-nums`.
- `.rp-index-name`: display font, 400, `font-size:clamp(24px,2.5vw,42px)` (=42px @1920),
  `line-height:1.06`, `letter-spacing:var(--track-heading)` (−.018em, ≈ −0.76px),
  `transition:transform .6s cubic-bezier(.2,.7,.2,1)`.
- `.rp-index-group` + `.rp-micro`: sans, 12px, `line-height:1.4`, `letter-spacing:.12em`,
  `text-transform:uppercase`, `color:#5c6350`, `white-space:nowrap`.
- `.rp-index-note`: 14px (`--type-small`), `line-height:1.65`, `color:#454a3d`,
  `max-width:48ch`, `grid-column:2/-1`, `margin-top:8px`.
- `.rp-text-link`: 12px, `letter-spacing:.12em`, uppercase, `gap:36px`, `line-height:1.6`,
  `padding:12px 0`, underline `::after` `scaleX(.22)→1` on hover (`.55s cubic-bezier(.2,.7,.2,1)`),
  arrow span 23px, hover arrow `translate(4px,-4px)` (`.5s`).

## 3. Behavior (runtime probes)

- **Rows/plates are linked by index** (`data-row="N"` ↔ `data-plate="N"`); exactly one plate has
  `data-shown` at a time (plate 0 is shown initially).
- **Scroll-linked activation**: each row gets ScrollTrigger `start:"top 62%"`, `end:"bottom 62%"`
  (the 62%-viewport line). `onToggle` toggles `data-active` on the row; when active, the matching
  plate gets `data-shown` and all others lose it. Verified: at a given scrollY the active row is the
  one straddling the 62% line.
- **is-live** class is added to the list on mount (reduced-motion branch excluded). CSS: inactive
  rows `opacity:.4` (desktop) / `.55` (mobile); `[data-active]` rows `opacity:1` and their
  `.rp-index-name` `translateX(10px)`.
- **Plate transition**: opacity crossfade `opacity .75s cubic-bezier(.4,0,.2,1)`; no clip/transform.
- **Hover (real mouse)**: moving the mouse over rows 0 → 5 → 11 and leaving the list changed
  nothing (no pointer handlers, no hover CSS) — activation is purely scroll-driven.
- **Leaving the list / idle 6 s**: no auto-advance; the last-shown plate stays (never resets to 0).
- **Keyboard**: on the live site rows are NOT focusable (plain `<li>`); Tab reaches the foot link
  button; `h1` has `tabIndex=-1` (programmatic focus target).
- **Stage**: sticky at `top:18vh` while rows scroll (no pin).
- **Mobile 390×844 (touch)**: section `padding:11vh 9vw 9vh`; body becomes 1 column
  (`gap:2.4rem`); stage `aspect-ratio:16/10`, `z-index:2`, `top:9vh`, still sticky; rows
  `grid-template-columns:44px minmax(0,1fr)`, opacity .55, group/note placed under the name
  (`grid-column:2`, group `margin-top:6px`); foot becomes column, `gap:18px`; range/fulls wrap.
  Touch scrolling activates rows exactly like wheel (same 62% band).

## 4. Entrance animations (measured; code + runtime)

- Title lines `.rp-index-title .rp-clip > span`: `yPercent:112 → 0`, `duration:1.25`,
  `stagger:.12`, `ease:"power3.out"`, `paused`, played on first `requestAnimationFrame`
  (mount-time, NOT scroll-triggered; verified curve 112→0 over ~1.05s with power3-out shape).
- `.rp-index-lead` + `.rp-index-foot`: from `y:26, opacity:0` → `duration:1`, `stagger:.12`,
  `ease:"power3.out"`, ScrollTrigger `trigger:".rp-index-head"`, `start:"top 80%"`, `once:true`
  (not reversible).
- Rows and stage: no entrance animation.
- Reduced motion (`prefers-reduced-motion: reduce`): title/lead/foot animations skipped,
  `is-live` not added, CSS forces rows opacity 1 and `transition:none` on plates (instant swap).

## 5. Implementation notes (this project)

- Scroll technique: sticky stage + ScrollTrigger triggers (the project already drives ScrollTrigger
  from Lenis in App.jsx); no pin, no extra Lenis, no rAF loop.
- Fonts reused from InteriorsSection: display headings `'Instrument Serif', var(--font-display)`,
  body `var(--font-body)`; colors from live computed styles (paper/ink/line/5c6350/454a3d/e4e1d6).
- Added (per task): rows focusable + pointer activation with same visual behavior as scroll
  activation; on leave/blur control returns to the scroll-linked state; plates stay `aria-hidden`.
- Content lives in `src/data/collectionContent.js`; `image:null` renders a neutral earth-tone
  gradient with the room name inside the plate; a path renders `<picture>` (avif/webp/jpg,
  sizes 42vw), eager for the first two, lazy rest, all preloaded (set eager) once the section is
  within 1.5 viewports.
