---
name: Autopsy
description: A calm lavender workspace where risk is the only loud thing.
colors:
  canvas: "#f7f5fc"
  surface: "#ffffff"
  subtle: "#f3f0fa"
  line: "#e9e4f4"
  line-strong: "#d9d2ea"
  ink: "#1f1b2e"
  ink-soft: "#464158"
  muted: "#66617a"
  accent: "#7c3aed"
  accent-hover: "#6d28d9"
  accent-soft: "#efe9fe"
  accent-ink: "#5b21b6"
  tile-lavender: "#efeafd"
  tile-mint: "#e9f7ec"
  tile-peach: "#fdeee3"
  tile-sky: "#e8f0fd"
  risk-stagnation: "#f0567a"
  risk-overdue: "#f59e0b"
  risk-flapping: "#8b5cf6"
typography:
  display:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 800
    lineHeight: 1.4
    letterSpacing: "-0.02em"
  stat:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "\"tnum\" 1"
  body:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.43
  caption:
    fontFamily: "Manrope, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.33
rounded:
  control: "12px"
  pill: "16px"
  card: "24px"
  full: "9999px"
spacing:
  card-pad: "24px"
  tile-pad: "24px 28px"
  grid-gap: "20px"
  stack: "24px"
  page-x: "32px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "10px 20px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
    textColor: "{colors.surface}"
  button-secondary:
    backgroundColor: "{colors.subtle}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  button-secondary-hover:
    backgroundColor: "{colors.line}"
  input-field:
    backgroundColor: "{colors.subtle}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "12px 16px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "{spacing.card-pad}"
  summary-tile:
    backgroundColor: "{colors.tile-lavender}"
    textColor: "{colors.ink}"
    typography: "{typography.stat}"
    rounded: "{rounded.card}"
    padding: "{spacing.tile-pad}"
  nav-item:
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.pill}"
    padding: "12px 16px"
  nav-item-hover:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.ink}"
  text-link:
    textColor: "{colors.accent-ink}"
    typography: "{typography.label}"
---

# Design System: Autopsy

## Overview

**Creative North Star: "The Quiet Ward"**

Autopsy is a light, calm workspace for a product whose whole job is noticing what is going wrong. The ground is a faint lavender canvas, content sits on white cards with generous 24px corners and soft violet-tinted shadows, and borders are lilac hairlines. Chrome stays quiet: the violet accent is spent on primary actions, the selected navigation pill and links, and nowhere else. Colour volume is reserved for two jobs: pastel summary tiles that hold the headline totals, and risk states (rose, amber, violet, and a red-to-green level ladder) that tell the member what needs attention.

The world replaced an earlier dark slate-and-blue ops console. It deliberately rejects that look, and it rejects the generic grey SaaS admin too: neutrals are tinted toward violet (hue about 300) rather than grey, and headings are heavy Manrope rather than a neutral system face. Density is comfortable, not compact: one dashboard reads as a greeting, four totals, three side-by-side analysis cards, then a task board.

**Key Characteristics:**
- Lavender-white canvas (`canvas`) under white cards (`surface`), separated by hairline lilac borders (`line`).
- One violet accent for action and selection; never decorative fills on chrome.
- Pastel summary tiles (lavender, mint, peach, sky) carrying big tabular numbers and a coloured line icon.
- Risk is the loudest colour on any screen.
- Manrope everywhere; extrabold headings with tight tracking (-0.02em).
- Soft, violet-tinted, offset shadows; corners from 12px (controls) to 24px (cards).

## Colors

A violet-tinted light palette: near-white lavender neutrals, a single saturated violet, pastel tiles, and a small risk spectrum.

### Primary
- **Autopsy Violet** (`accent`): primary buttons, the focus ring, spinners, the donut's flapping segment family, icons that mark "this is the product speaking". White text on it is 5.7:1.
- **Pressed Violet** (`accent-hover`): hover and pressed state of every primary button. Never used at rest.
- **Violet Ink** (`accent-ink`): accent-coloured text on light surfaces (links, "View all", avatar initials, the sidebar card's body). 8:1 on white; use this, not `accent`, when violet must be read as text.
- **Lavender Wash** (`accent-soft`): hover fill for navigation items and icon buttons, quiet accent backgrounds.

### Secondary
- **Pastel tiles** (`tile-lavender`, `tile-mint`, `tile-peach`, `tile-sky`): backgrounds of the four summary tiles only. Each pairs with a deeper line icon of its own hue (violet, green, orange, blue). They are not general-purpose section colours.

### Tertiary
- **Stagnation Rose** (`risk-stagnation`), **Overdue Amber** (`risk-overdue`), **Flapping Violet** (`risk-flapping`): the three risk types, used as donut segments and legend dots, and as the hue family of their badges. These are graphical colours, not text colours; text on them or about them uses the 700-weight of the same hue.
- **Risk level ladder** (observed, not yet tokenized): risk scores map to pills with a 50-tint background and 700-weight text, and bars in the 400–500 weight. On the dashboard the ladder is: red above 80 ("High risk"), orange above 50 ("Moderate"), amber above 30 ("Minor"), green otherwise ("Healthy"). Project and severity badges on the project and risk pages use the same 50/700/200 (background/text/border) pattern.

### Neutral
- **Lavender Canvas** (`canvas`): page ground, mobile drawer, row hover inside cards.
- **White** (`surface`): cards, modals, menus, primary-button text.
- **Mist** (`subtle`): input wells, secondary-button fill, progress-bar tracks, the donut track.
- **Lilac Hairline** (`line`): every border and divider; also the secondary-button hover fill.
- **Lilac Rule** (`line-strong`): hover border on interactive cards, scrollbar thumb.
- **Aubergine Ink** (`ink`): headings, numbers, primary text (16:1).
- **Plum Grey** (`ink-soft`): body text and descriptions (9:1).
- **Dusk Grey** (`muted`): secondary text, metadata, placeholder, icon buttons at rest (5.3:1).

### Named Rules
**The Loud Risk Rule.** Saturated colour belongs to risk states. Chrome (sidebar, headers, card frames) stays in the lavender neutrals plus the one violet accent; if a non-risk element is the most saturated thing on screen, it is wrong.

**The Tinted Neutral Rule.** Every neutral leans violet (hue about 300). No pure greys (`slate`, `gray`, `zinc`) for text, borders or fills.

**The Ink-Not-Accent Rule.** Violet text uses `accent-ink`; `accent` is a fill and icon colour.

## Typography

**Display Font:** Manrope (with ui-sans-serif, system-ui)
**Body Font:** Manrope
**Label/Mono Font:** Manrope with tabular figures (`.num`) for numbers

**Character:** One geometric-humanist family carries everything; hierarchy comes from weight (800 headings against 400–600 text) and tight negative tracking on h1–h3, not from a second face. Manrope is self-hosted as a variable font (weights 200–800) in two subsets.

### Hierarchy
- **Display** (800, 2.75rem, 1.25): the dashboard greeting. The auth pages' marketing panel goes larger (3.75rem, 700) and is the only place that does.
- **Headline** (700, 1.875rem, 1.2): page titles on Projects, Risks, Settings, project detail.
- **Title** (800, 1.25rem): card headings on the dashboard ("Project Risk Overview", "Risk Breakdown"). Other pages and the modal title use 600 at 1.125–1.25rem.
- **Stat** (800, 1.875rem, 1, tabular): summary-tile values; the donut total goes to 2.25rem.
- **Body** (400, 1rem, 1.5): descriptions and empty-state copy in `ink-soft`.
- **Label** (600, 0.875rem): links, pills, buttons, form labels. Buttons sit at 500–600.
- **Caption** (500, 0.75rem): metadata, timestamps, email under the account name.

### Named Rules
**The Tabular Count Rule.** Any number that sits in a column or changes in place carries `.num` (tabular figures).

**The Weight-Not-Case Rule.** Hierarchy is weight and size. The build uses no uppercase labels and no tracked-out small caps; keep it that way.

## Layout

A two-column app shell: a 256px left rail (collapsible to 96px) on the canvas, and a scrolling main column capped at 1480px, padded 20px on small screens and 32px from `sm`. Below `lg` (1024px) the rail becomes a 288px slide-in drawer opened by a floating menu button, and the main column gains top padding to clear it.

The dashboard runs a 12-column grid at `xl` (1280px): summary tiles in a 2-up then 4-up row, then the three analysis cards three-up at spans of 5/3/4 (overview first, full width at `md` above the other two). The task board below splits into three columns from `md`. Cards stack with 20px gaps; sections stack 24px apart. Cards pad 24px; tiles pad 20px, 24–28px from `sm`. Forms and auth cards pad 32px.

## Elevation & Depth

A hybrid: tonal layering does most of the work (white `surface` on lavender `canvas`, `subtle` wells inside cards), and two soft shadows tinted with deep violet (`rgb(76 29 149)`) lift cards and floating pieces. Shadows are offset downward with a negative spread, so they read as a gentle glow under the card rather than a dark edge.

### Shadow Vocabulary
- **Card** (`box-shadow: 0 1px 2px rgb(76 29 149 / 0.04), 0 8px 24px -12px rgb(76 29 149 / 0.14)`): resting cards, summary tiles, floating icon buttons.
- **Raised** (`box-shadow: 0 2px 4px rgb(76 29 149 / 0.05), 0 18px 40px -16px rgb(76 29 149 / 0.25)`): hover state of interactive cards (with a 2px lift) and the dashboard's Risk Monitor callout.

### Named Rules
**The Violet Shadow Rule.** Shadows are tinted violet and come only from the two tokens. Neutral grey drop shadows do not belong in this world.

## Shapes

Rounded and soft throughout, stepping up with the size of the object: 12px for controls (buttons, inputs, menus, small icon wells), 16px for navigation pills, list rows, modals and mid-size cards, 24px for dashboard cards, summary tiles and the sidebar feature card, and full circles for avatars, legend dots, progress bars and score pills. Borders are always 1px `line`; there are no heavy strokes. The mark (`/autopsy-mark.svg`) is a rounded "A" in a violet-to-indigo gradient with a lighter lilac inner wedge; it is the only gradient-filled glyph in the system.

## Components

### Buttons
Solid, rounded and direct.
- **Shape:** gently rounded (12px); the dashboard's empty-state call to action uses 16px.
- **Primary:** `accent` fill, white text, 500–600 weight, 10px by 20px (12px vertical in modals and forms, full-width 14px vertical on auth forms). Disabled at 60% opacity with a not-allowed cursor; every primary button carries the disabled state.
- **Hover / Focus:** fill steps to `accent-hover` (colour transition only). Keyboard focus is the global 2px `accent` outline offset 2px.
- **Secondary:** `subtle` fill, 1px `line` border, `ink` text; hover fills with `line`.
- **Icon button:** 10px padding, `muted` icon; hover turns `ink` on `accent-soft` (or `subtle` inside a modal).

### Chips
- **Risk level pill:** full radius, 50-tint background, 700 text, 0.75rem semibold, 4px by 10px, sitting at the end of the row after the score.
- **Status and severity badge:** the same hue pattern plus a 200-weight border, used for project status and risk type on list pages.

### Cards / Containers
- **Corner Style:** 24px on the dashboard; 16px on project and risk list cards; 12px for compact nested cards.
- **Background:** `surface`.
- **Shadow Strategy:** Card at rest; interactive cards add a 2px lift, the Raised shadow and a `line-strong` border on hover (0.3s, expo-out), with the lift dropped under reduced motion.
- **Border:** 1px `line`.
- **Internal Padding:** 24px.

### Inputs / Fields
- **Style:** `subtle` well (white on auth pages), 1px `line` border, 12px radius, 12px by 16px padding (48px left when a leading 20px `muted` line icon is present), `muted` placeholder.
- **Focus:** border shifts to violet with a 2px violet ring at 30% and a 3px violet halo at 15%.
- **Compact select:** native appearance removed; `surface` fill, 1px `line` border, 12px radius, 8px by 12px with 36px right padding for a 16px `muted` chevron line icon, 0.875rem semibold `ink` text, the same 2px violet focus ring.

### Navigation
- **Rail:** the mark and wordmark (1.7rem, 800) at top, then four items. Each item is a 16px-radius pill, 12px by 16px, 1.05rem, with a 20px line icon.
- **States:** rest is `ink-soft` at 500; hover fills `accent-soft`; the active item fills a deeper lavender (violet-200 at 70%) with `ink` text at 700 and a heavier icon stroke, and carries `aria-current="page"`.
- **Foot:** the Risk Monitoring feature card, then the account row (initial avatar, name, email, log-out icon button).
- **Mobile:** a slide-in drawer on `canvas` behind a 30% `ink` scrim.

### Summary Tile (signature)
A pastel tile (`tile-*`) at 24px radius with the Card shadow, holding a 36px line icon in the tile's deeper hue, a tabular extrabold total and a one-line `ink-soft` label. Four sit in a row; each tile's hue is fixed to its meaning (lavender projects, mint tasks, peach at-risk, sky team).

### Project Risk Overview (signature)
One two-line row per project, highest risk first: a 40px bordered icon well, the project name (700), its tabular score (800) and the level pill on the first line; an 8px full-radius bar on a `subtle` track in the level's colour on the second. Rows hover to `canvas`.

### Risk Alerts (signature)
A stack of 16px-radius rows, each a `surface` card with a 1px `line` border: a 44px circular icon well in the risk type's 50-tint with its 600-weight icon, the alert title (700, `ink`), and the message in 0.875rem `ink-soft` clamped to two lines (three from `xl`), ending in a `muted` chevron. Hover strengthens the border to `line-strong` and adds the Card shadow.

### Risk Breakdown Donut (signature)
A 160px ring (stroke 18) on a `subtle` track, one segment per open risk type in its `risk-*` colour with 3px gaps, the total centred in Stat type. A legend of 12px dots with tabular counts is stacked under the ring. Each risk type has a fixed line icon: stagnation a paused circle, overdue an hourglass, flapping a refresh loop; the rule-based detection itself is marked with a radar icon.

### Sidebar Feature Card (signature)
A 24px-radius card at the rail's foot with a soft violet-to-fuchsia wash and two blurred pastel orbs clipped at its corner, a lightning icon, an 800-weight title and `accent-ink` copy. It links to the risk monitor. The wash and orbs belong to this card only.

## Do's and Don'ts

### Do:
- **Do** use the `@theme` tokens (`canvas`, `surface`, `subtle`, `line`, `ink`, `ink-soft`, `muted`, `accent*`) for every role they name.
- **Do** keep text at `muted` (#66617a) or darker; it is the lightest text that passes AA on white.
- **Do** colour risk by type with `risk-stagnation`, `risk-overdue` and `risk-flapping`, and by level with the red/orange/amber/green 50-tint pill and 700 text.
- **Do** give dashboard cards 24px corners, a 1px `line` border and the Card shadow.
- **Do** mark counts and scores with tabular figures.
- **Do** keep the global `:focus-visible` outline (2px `accent`, 2px offset) and the reduced-motion rule that keeps state changes and drops decorative movement.

### Don't:
- **Don't** return to the dark slate or blue console palette, or to neutral greys (`slate`, `gray`) for text and borders.
- **Don't** spend saturated colour on chrome; the violet accent is for actions, focus and selection.
- **Don't** use Tailwind's default grey shadows (`shadow-lg`, `shadow-xl`, `shadow-2xl`); use `shadow-card` or `shadow-raised`.
- **Don't** use the pastel tile colours as section or page backgrounds.
- **Don't** set text below 0.75rem.
- **Don't** add uppercase eyebrow labels above headings.
