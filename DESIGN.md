# DESIGN.md — thirayume.github.io (Portfolio + My Courses)

Tokens written down from the live site (Dec 2026). Both the portfolio (`index.html`) and My Courses (`/ai2026/index.html`) use these names; use the variables, never raw values. The planned "Aqua Splash" redesign (`cv_build/design/*.jpeg`) replaces this file after the Markdown migration.

## Feeling
Calm, technical and trustworthy: a researcher-engineer's site. Dark navy by default, with one blue for actions and one teal for highlights.

## Color

| Token | Dark (default) | Light | Role |
|---|---|---|---|
| `--bg` | `#0b1626` | `#f5f8fc` | Page background |
| `--bg2` | `#0f2038` | `#eef3fa` | Alternate section background |
| `--card` | `#13243f` | `#ffffff` | Cards, chips, buttons (secondary) |
| `--ink` | `#eaf1fb` | `#142035` | Headings, body text |
| `--soft` | `#9fb3cf` | `#41506a` | Secondary text, descriptions |
| `--mut` | `#6f86a6` | `#74859f` | Meta text (dates, clients); use only at ≥ 13px |
| `--line` | `rgba(255,255,255,.09)` | `rgba(15,35,70,.10)` | Borders, dividers |
| `--accent` | `#3b8fe0` | `#3b8fe0` | Primary: buttons, links, eyebrow, active filter |
| `--accent2` | `#5fd0c8` | `#5fd0c8` | Highlight: focus ring, "Featured", demo links, free badge |

- One primary (`--accent`) and one accent (`--accent2`); no other hues. Status colors are not needed yet.
- Text contrast: `--ink` and `--soft` on `--bg` pass 4.5:1 in both themes. `--mut` is for meta text only.

## Typography
- Families: `--sans` = Inter + Noto Sans Thai (body); `--disp` = Sora + Noto Sans Thai (headings, numbers). In Thai mode Noto Sans Thai leads.
- Scale (px): 52 hero · 36–40 section title (`h2.sec`) · 20 card title (featured) · 18 card title · 16–17 body/lead · 14.5 card text · 13 meta/eyebrow · 12 tags.
- Weights: 400 body, 600 buttons/labels, 700 titles, 800 hero/display.
- Eyebrow: 13px, 700, uppercase, letter-spacing .22em, `--accent`.
- Line length: lead paragraphs max ~680px.

## Spacing & layout
- Base unit 4px; common gaps 8 / 12 / 16 / 20 / 24 / 36px.
- Content width `--maxw` = 1120px, side padding 24px.
- Sections: ~96px vertical padding; alternate `--bg` / `--bg2`.
- Grids: `cards3` (3 → 1 column under 900px), `cards2`.

## Shape & depth
- Radius: `--r` = 18px (cards), 10–12px (images, small boxes), 999px (pills: buttons, chips, tags, filters).
- One shadow: primary button glow `0 8px 24px -8px var(--accent)`. Cards use borders, not shadows; hover = lift 4px + accent-tinted border.

## Components
- **Buttons:** `.btn` pill on `--card` with `--line` border (secondary); `.btn.primary` blue gradient, white text; `.btn.sm` for compact. Focus: 2px `--accent2` outline, 3px offset.
- **Nav:** text links in `--soft`; "My Courses" is the only outlined pill (`.navcta`). Under 900px it collapses to the burger menu.
- **Filters:** pill buttons (`.gfilters`), active = `--accent` fill.
- **Cards:** `.card` with optional 16:9 screenshot (click opens lightbox), category tag, title, text, links (`.plinks`, `--accent2`), tags. Featured projects: teal-tinted border + "★ Featured".
- **Lists:** `.docrow` / `.honor` = date column + text, divided by `--line`.
- **Lightbox:** dark overlay, close is a `<button>` with `aria-label`, image `alt` = caption.

## Imagery & icons
- Real screenshots only (cropped to the app, no browser chrome, no personal data). Confidential projects get no image.
- Icons: emoji in expertise/membership cards (legacy); My Courses uses text badges. Do not add a second icon set.
- Social preview: 1200×630, navy background, white title, teal pill (see `/ai2026/assets/og-courses.png`).

## Don'ts
Purple-blue gradients, glassmorphism, gradient text, emoji as primary icons in new components, more than one accent color.
