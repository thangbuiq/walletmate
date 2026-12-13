---
version: alpha
name: WalletMate
description: Calm, terminal-flavoured money tracker. Dark-first, mobile-first PWA.
colors:
  dark:
    background: "#020403"
    surface: "#050d0b"
    border: "#374441"
    text: "#e4edec"
    text-dim: "#7b9595"
    muted: "#354d4a"
    primary: "#54f8bd"
    on-primary: "#020403"
    accent-dim: "#043726"
    expense: "#f94144"
    income: "#4ec983"
    warning: "#efa800"
  light:
    background: "#f7f8fc"
    surface: "#ffffff"
    border: "#b6bac7"
    text: "#1a1d2e"
    text-dim: "#646b82"
    muted: "#9ba3b5"
    primary: "#4560e6"
    on-primary: "#ffffff"
    accent-dim: "#eef1ff"
    expense: "#cc3a3a"
    income: "#1d8449"
    warning: "#9a6a0c"
typography:
  display:
    fontFamily: Doto
    fontSize: 2.5rem
    fontWeight: 400
    lineHeight: 1.05
  card-title:
    fontFamily: Space Grotesk
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 1.2
  greeting:
    fontFamily: Doto
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: Space Grotesk
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: Space Grotesk
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.5
  caption:
    fontFamily: Space Grotesk
    fontSize: 0.75rem
    fontWeight: 400
    lineHeight: 1.4
  eyebrow:
    fontFamily: Space Mono
    fontSize: 0.7rem
    fontWeight: 400
    letterSpacing: 0.15em
  label:
    fontFamily: Space Mono
    fontSize: 0.7rem
    fontWeight: 400
    letterSpacing: 0.1em
  amount:
    fontFamily: Space Mono
    fontSize: 1rem
    fontWeight: 500
    fontFeature: '"tnum"'
rounded:
  xs: 10px
  sm: 10px
  md: 14px
  lg: 14px
  sheet: 16px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  section: 28px
  tap: 44px
motion:
  fade-in:
    duration: 300ms
    timingFunction: ease-out
  press:
    duration: 150ms
    timingFunction: ease-out
  sheet:
    duration: 250ms
    timingFunction: cubic-bezier(0.32, 0.72, 0, 1)
components:
  card:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.text}"
    rounded: "{rounded.md}"
    padding: 16px
  card-light:
    backgroundColor: "{colors.light.surface}"
    textColor: "{colors.light.text}"
    rounded: "{rounded.md}"
    padding: 16px
  button-primary:
    backgroundColor: "{colors.dark.primary}"
    textColor: "{colors.dark.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    height: 48px
  button-primary-light:
    backgroundColor: "{colors.light.primary}"
    textColor: "{colors.light.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    height: 48px
  input:
    backgroundColor: "{colors.dark.background}"
    textColor: "{colors.dark.text}"
    typography: "{typography.amount}"
    rounded: "{rounded.sm}"
    height: 44px
  segmented-active:
    backgroundColor: "{colors.dark.accent-dim}"
    textColor: "{colors.dark.primary}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
  tip-card:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.text}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: 16px
  bottom-nav:
    backgroundColor: "{colors.dark.background}"
    textColor: "{colors.dark.text-dim}"
    typography: "{typography.label}"
    height: 72px
  page:
    backgroundColor: "{colors.dark.background}"
    textColor: "{colors.dark.text}"
  page-light:
    backgroundColor: "{colors.light.background}"
    textColor: "{colors.light.text}"
  divider:
    backgroundColor: "{colors.dark.border}"
    height: 1px
  divider-light:
    backgroundColor: "{colors.light.border}"
    height: 1px
  placeholder:
    textColor: "{colors.dark.muted}"
  placeholder-light:
    textColor: "{colors.light.muted}"
  amount-expense:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.expense}"
    typography: "{typography.amount}"
  amount-income:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.income}"
    typography: "{typography.amount}"
  amount-expense-light:
    backgroundColor: "{colors.light.surface}"
    textColor: "{colors.light.expense}"
    typography: "{typography.amount}"
  amount-income-light:
    backgroundColor: "{colors.light.surface}"
    textColor: "{colors.light.income}"
    typography: "{typography.amount}"
  streak:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.warning}"
  streak-light:
    backgroundColor: "{colors.light.surface}"
    textColor: "{colors.light.warning}"
  segmented-active-light:
    backgroundColor: "{colors.light.accent-dim}"
    textColor: "{colors.light.primary}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
---

# WalletMate design system

## Overview

WalletMate is a personal money tracker that should feel calm and precise,
like a well-kept ledger in a terminal. It is dark-first and built for one
hand on a phone; desktop gets the same layout with a sidebar.

The look is inspired by Nothing and is the same in every theme. Three voices
carry the interface:

- **Dot matrix (Doto)**, uppercase, for display: page titles, card headings,
  section eyebrows and the greeting. Vietnamese uses Handjet, because Doto has
  no Vietnamese letters.
- **Sans (Space Grotesk)** for reading: card titles, descriptions, settings.
- **Mono (Space Mono)** for structure and money: field labels, dates, amounts.

The app ships six color themes (Classic, Nothing, Catppuccin, Dracula, Tokyo
Night and Gruvbox), each with a light and a dark variant. Themes change colors
only; fonts and shapes live in `app/design.css`. Nothing keeps
monochrome surfaces but full-color charts and green income, so data stays
readable. The tokens in this file are
the **Classic** theme and act as the reference.

## Colors

Colors are **roles**, not fixed values. Every theme variant fills the same
roles, so components only ever use the role (`bg-card`, `border-border`,
`text-destructive`), never a hex value.

- **background / surface:** page and card. Cards sit one small step above the
  page; there are no shadows.
- **border:** every card, input and divider. It must be clearly visible on
  both background and surface. Theme palettes come from code editors where
  borders are nearly invisible, so the app mixes each theme's border 18%
  toward its text color.
- **text / text-dim / muted:** primary text, secondary text (greeting,
  captions), and placeholders or disabled states.
- **primary:** the single accent. Used for the main action, active nav item,
  eyebrows and selection. One primary action per screen.
- **expense / income:** red for money out, green for money in. Never swap
  them, and never use them for anything else.
- **warning:** streak flame and attention states.
- **charts:** eight distinct hues per theme (`--chart-1` to `--chart-8`) for
  category breakdowns, in a fixed order.

Implementation: `walletmate-pwa-app/lib/palette.ts` is the source of truth for
all themes. It generates `.dark[data-palette=x]` and `.light[data-palette=x]`
CSS variable blocks; Classic lives in `app/globals.css`. To add a theme, add a
palette entry with both variants and every role filled.

## Typography

- **display** is for page titles only (one per page).
- **card-title** heads each card and chart.
- **greeting** is the top line of the dashboard: uppercase dot matrix.
- **eyebrow** is uppercase mono in the primary color and names a section
  ("ADD TRANSACTION", "OVERVIEW"). Keep it short; never two in a row without
  content between them.
- **amount** uses tabular figures. Expense amounts are prefixed with "-",
  income with "+".

Compact money (in tight spots like the top snapshot) uses K for thousands
and Tr / Tỷ for millions and billions in Vietnamese: "913,8K ₫", "9,1 Tr ₫".

## Layout

- Single column on mobile with 16px side padding; max content width 940px.
- Sections are separated by 28px on mobile and grow on larger screens.
- Order on the dashboard: greeting and today snapshot, add transaction,
  overview, analytics (saving tips first, then charts), recent transactions.
- Every tap target is at least 44px tall. The bottom nav respects the iOS
  safe area.

## Elevation & Depth

Flat. Depth comes from the surface step and a visible border, not shadows.
Overlays (settings sheet, dialogs) dim and blur the page behind them.

## Shapes

Modular and softly rounded: 14px cards, 10px buttons and inputs, 12px
segmented groups with concentric inner corners. Only switches are fully round.
A dot grid backs the page and dividers are dashed.

## Motion & Micro-interaction

Short and functional. Content fades in once (300ms), presses tint the
control, sheets slide with an iOS-like curve and can be dragged down to
close. Respect `prefers-reduced-motion` (fades are `motion-safe` only).

## Voice & Content Strategy

Vietnamese and English, same tone: short, warm, a little playful in the
greeting, plain everywhere else. Tips state a fact with the numbers, then
one concrete action ("gấp ~3,7 lần", not "+265%"). Money is shown in the
currency it was entered in; converted values are marked with "≈".

## Components

- **Cards** → `@walletmate-pwa-app/components/ui/card.tsx`: `card`, `card-light`
- **Buttons** → `@walletmate-pwa-app/components/ui/button.tsx`: `button-primary`
- **Transaction form** → `@walletmate-pwa-app/components/forms/TransactionFields.tsx`:
  `input`, `segmented-active` (type, currency)
- **Today snapshot** → `@walletmate-pwa-app/components/dashboard/TodaySnapshot.tsx`
- **Saving tips** → `@walletmate-pwa-app/components/dashboard/DailyTips.tsx`: `tip-card`
- **Theme picker** → `@walletmate-pwa-app/components/shared/PalettePicker.tsx`
- **Bottom nav** → `@walletmate-pwa-app/components/shared/BottomNav.tsx`: `bottom-nav`

## Do's and Don'ts

- **Do** use role tokens (`bg-card`, `border-border`, `text-success`); a hex
  value in a component breaks all other themes.
- **Do** keep borders at full strength; no `border-border/50` style fades.
- **Do** mask income amounts through `MaskedAmount` so "hide income" works
  everywhere.
- **Don't** add shadows, gradients or glass effects (the dot grid is the one
  background motif).
- **Don't** add a second accent color or use red/green for non-money states.
- **Don't** use emoji in UI copy; use lucide icons.
- **Don't** write em dashes in copy or code; use a hyphen, comma or colon.
