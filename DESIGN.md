# DESIGN.md — AQUA SPLASH (thirayume.github.io + /MyCourse)

Liquid-glass, underwater design system shared by the portfolio and My Courses (`/MyCourse`).
References: `cv_build/design/*.jpeg` (Main, ai2026, animations, ecosystem, light).

**Source of truth:** `assets/aqua/aqua-theme.css`, `aqua-ui.js`, `ambient.js` in this repo.
`cv_build/sync_aqua_theme.py` copies them to `ai2026/assets/aqua/` (`--check` exits 1 when stale). Edit here only.
Always use the variables, never raw values.

## Feeling
Calm and luminous, like deep water: obsidian-teal depth, aqua light, frosted glass with a thin specular edge.
Motion is slow and physical (springs, ripples, drift), never bouncy.

## Color

| Token | Dark (default) | Light | Role |
|---|---|---|---|
| `--bg` / `--bg2` | `#06131A` / `#0C222D` | `#F2FAFB` / `#E4F4F6` | Page / alternate surfaces |
| `--glass` | `rgba(12,34,45,.52)` | `rgba(255,255,255,.58)` | Frosted cards (with `backdrop-filter`) |
| `--glass-strong` | `rgba(12,34,45,.78)` | `rgba(255,255,255,.82)` | Menus, lite tier (no blur) |
| `--ink` | `#E8F7F8` | `#06131A` | Headings, body |
| `--soft` / `--mut` | `#A7C6CB` / `#6F939B` | `#2E4A53` / `#5A7780` | Secondary / meta text |
| `--accent` | `#85CED1` | `#1C7479` | Text-safe accent (links, eyebrows) |
| `--aq-aqua` | `#85CED1` | same | Fills: primary button, active chip, dots |
| `--aq-cyan` | `#B8F2F5` | same | Luminous highlight, specular edge |
| `--line` / `--line-strong` | aqua 16% / 34% | teal 22% / 42% | Borders |

- Text on aqua fills is always `--on-accent` (`#06131A`).
- Light mode swaps the accent to deep teal `#1C7479` for AA contrast.
- Theme lives in `localStorage.theme` (`dark`|`light`, default dark) and is shared by both sites. Language uses `localStorage.lang`: the portfolio defaults to `en`, ai2026 to `th`.

## Typography
- One family: **Prompt** 300–700 (Latin + Thai). `--sans` = `--disp`.
- Display tracking `-0.03em` (`--track-disp`); Thai eyebrows and tags drop the wide tracking.
- Fluid sizes: `--fs-hero` clamp(52px, 7.4vw, 124px) · `--fs-h2` clamp(28px, 3.6vw, 46px) · `--fs-lead` clamp(15.5px, 1.35vw, 18.5px).
- Hero H1 uses gradient text and `nowrap`. Body text never uses gradients.

## Glass
- `.aq-glass`: `--glass` + blur(16px) saturate(140%) + shadow. The 1px specular border is a `::before` gradient (`--spec-a → --spec-b → --spec-c`) masked to a ring.
- `.is-glow` adds the aqua halo (active/featured).
- `[data-aq-tilt]` gives a ±4° pointer tilt plus a cursor sheen (`aqua-ui.js`). Off on touch devices and with reduced motion.

## Depth layers (portfolio hero)
| Layer | Content | Parallax |
|---|---|---|
| L0 | caustics (half-res render target, also the transmission background) | 0.2× |
| L1 | glass ribbons hugging the portrait | 0.5× |
| L2 | cut-out portrait, counter-tilt + rim light | 1.0× |
| L3 | droplets / bokeh (`.hero__drops`, pure CSS — one WebGL context per page) | drift |
| L4 | bento glass cards, ±4° tilt + sheen | DOM |

- 3D (`hero3d.js`, three.js r188 vendored, importmap) lazy-loads after text and portrait. The camera follows a Catmull-Rom spline Hero → Story → Journey → About → Projects → Hubs → Contact; the sculpture stays at the edges so text always wins.
- Sub-pages and ai2026 use `ambient.js`: one raw-WebGL fullscreen pass (caustics + bubbles), no three.js.

## Quality tiers (`AQ.tier`)
- **full**: transmission/dispersion glass (transmission pass at ½ resolution), 40 droplets, DPR ≤ 1.5, adaptive DPR steps down only (never back up — no buffer thrash).
- **lite** (touch, < 820px, ≤ 4 cores, < 4 GB, or a weak GPU — Intel UHD/HD/Iris, software renderers, mobile GPUs, read from
  `WEBGL_debug_renderer_info` in `aqua-ui.js`): no transmission, no blur on glass, 30fps, and while the page is being scrolled
  the 3D layer redraws at ~20fps so the compositor keeps scrolling smooth (Chrome on dual-GPU laptops runs on the iGPU).
- **runtime step-down**: in full tier, if frames stay slower than ~40fps the scene first drops to DPR 1, then switches to the
  lite look (materials swapped, blur off) and remembers that for 3 days (`localStorage["aq-fx-slow"]`).
- Test override: `?fx=full`, `?fx=lite`, `?fx=static` (remembered), `?fx=auto` to clear. `AQ3D.fps` / `AQ3D.degraded` in the console.
- **static** (`prefers-reduced-motion`): CSS poster (`.aq-bg-static`), single still frame, no tilt or reveal.
- All animation pauses when the tab is hidden. Sound is off by default (`localStorage["aq-sound"]`) and no AudioContext is created before a gesture.

## The Deep Dive (portfolio scroll story — `assets/aqua/story.js`)
The page is written for someone deciding whether to hire him (as fractional CTO, technology & AI consultant, project /
program manager or business & digital-transformation consultant). It is one continuous dive: **Surface** (hero) →
**00 Diving in** (the About paragraph lights up word by word, pinned) → **01 Hire me as…** (four role cards from
`content/services/*.md`, each with what you get and proof from real work, plus a 4-step "how an engagement runs" strip) →
**Projects & Systems** (+ "Work in pictures": system/field photos only — certificates live on `certificates.html`) →
**Journey** (three eras: Foundations 2004–09 · Teaching & Building 2010–17 · Research & AI 2018–now; pinned era panel beside a
scrolling list of moments) → expertise ribbon → about / stack / work / research (speaking rows open their invitation
letters) → hubs → team → **Back to surface** at Contact, which carries the free/busy Google Calendar embed.
Nav: Services · Projects · Journey · Research · Hubs · Contact. Chapter ids live in `story.js` (`CH`, `BIG`) and the 3D camera
stops in `hero3d.js` (`ids`, `preset`) — keep both in page order when sections move.
- Built only from CV data (timeline, education, honors, featured publication, gallery). The three era headlines are the only
  hand-written copy, and they summarise those same facts — keep them in sync when the CV changes.
- Era art is hand-drawn SVG (strata + code bracket · ripples from a drop · neural net scanning an egg-cell), drawn by scroll via
  `pathLength=1` + `stroke-dashoffset`. "Evidence" cards are real gallery images and open the lightbox.
- Water deepens with scroll (`.aq-deep`, opacity only) and lightens again for Contact. Depth gauge (≥ 1400px) + "now diving" pill.
- Big outlined section words (`.bigword`) and the slanted ribbon move with scroll.
- Engine: one passive scroll listener → one rAF; positions measured only on resize; per frame it writes `--p` on scene elements
  and a few transforms — never on `<html>`. Reduced motion (`html.story-rm`): no pinning, everything in its final state.
- `body{overflow-x:clip}` (not `hidden`) — `hidden` makes body a scroll container and breaks every `position:sticky`.

## Components (aqua-theme.css)
`.aq-topbar` (floating frosted bar; nav collapses to `.aq-burger` ≤ 1100px) · `.aq-back` · `.aq-brand` + `.aq-dot` · `.aq-switcher` (sub-site menu) · `.aq-iconbtn` · `.aq-btn` / `--primary` / `--sm` · `.aq-pill` · `.aq-chip` (`aria-pressed`) · `.aq-tag` · `.aq-search` + `.aq-kbd` · `.aq-eyebrow` · `.aq-h2` · `.aq-lead` · `.aq-reveal`.

- `html.aq-embed` opts a page out of the margin/padding/link reset. The Day 0 course uses it because its own stylesheet relies on browser defaults.
- ai2026 chrome comes from `ai2026/assets/site.js`: the top bar (← Portfolio · Courses · Prompt Library · Tools · switcher · theme · TH/EN) and footer. Links resolve from the script's own URL, so the pages work under any sub-path.

## Imagery
- Real screenshots only; confidential projects get no image. Logo: `logo-tm.svg` — a water drop holding a T→M ligature with a drip under the M (not a ™ sign). The hero portrait is a transparent WebP cut-out (`portrait.webp`, `portrait-sm.webp` ≤ 820px).
- OG images are 1200×630, rendered from `cv_build/og_template.html` (modes `main`, `courses`) by `render_brand_assets.py og`.

## Don'ts
- Fake data or mockup copy (model names, copy counters, version badges).
- Purple or other hues outside the aqua family (semantic red/amber only inside Day 0 games).
- Gradient body text.
- Glass on glass more than two levels deep.
- Animation that ignores reduced motion.
- Sound on by default.
