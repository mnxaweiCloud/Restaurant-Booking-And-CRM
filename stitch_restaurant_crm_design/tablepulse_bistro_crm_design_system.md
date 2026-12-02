---
name: "TablePulse Bistro CRM"
description: "Warm, high-clarity hospitality CRM design system anchored in burnt tangerine and toasted walnut on cream surfaces."
---

## Overview

TablePulse Bistro CRM is a warm, operational hospitality interface built for host stands, floor staff, and restaurant managers. Inspired by the energetic orange-red lunch badge, it pairs tactile cream and parchment surfaces with crisp burnt-tangerine actions and high-legibility tabular figures so staff can scan floor capacity, seat walk-ins, and inspect VIP guest profiles in seconds during peak service.

The visual style blends **Modern Operational Clarity** with **Tactile Hospitality Warmth**: tonal surface layering replaces heavy card borders, pill-shaped primary CTAs anchor key actions, and status hues carry strict semantic meaning for table readiness and reservation states.

## Colors

The palette derives from the brand's burnt tangerine (`#D45113`) and toasted walnut (`#8C5A2B`) over warm cream-tinted surfaces. Light mode is the primary operational polarity for bright host-stand visibility, with a complete dark mode role set for low-light evening dinner service.

- **Primary (`#A43800` / `#FFB59A`):** Burnt tangerine for primary CTAs ("Seat Guest", "+ New Booking"), active floor selections, and brand accents.
- **Secondary (`#845325` / `#FAB981`):** Toasted walnut for secondary actions, VIP tags, and hospitality metadata.
- **Status Tokens:** Semantic green (`success`), amber (`warning`), and crimson (`error`) communicate table and booking states—never used decoratively.

```yaml
colors:
  brand-flame: "#F45D22"
  success: "#1E6B45"
  on-success: "#FFFFFF"
  success-container: "#D3F2E0"
  on-success-container: "#0B3D24"
  warning: "#9A5B00"
  on-warning: "#FFFFFF"
  warning-container: "#FFE8C2"
  on-warning-container: "#4D2B00"
  light:
    primary: "#A43800"
    on-primary: "#FFFFFF"
    primary-container: "#CB4A0A"
    on-primary-container: "#FFFBFF"
    secondary: "#845325"
    on-secondary: "#FFFFFF"
    secondary-container: "#FDBC84"
    on-secondary-container: "#78491C"
    tertiary: "#005CAC"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#0075D7"
    on-tertiary-container: "#FEFCFF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FFF8F6"
    on-background: "#251914"
    surface: "#FFF8F6"
    surface-dim: "#EED5CD"
    surface-bright: "#FFF8F6"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#FFF1EC"
    surface-container: "#FFE9E2"
    surface-container-high: "#FCE3DB"
    surface-container-highest: "#F6DDD5"
    on-surface: "#251914"
    surface-variant: "#FEDBCF"
    on-surface-variant: "#594139"
    outline: "#8D7167"
    outline-variant: "#E1BFB4"
    inverse-surface: "#3C2D28"
    inverse-on-surface: "#FFEDE7"
    inverse-primary: "#FFB59A"
  dark:
    primary: "#FFB59A"
    on-primary: "#5A1B00"
    primary-container: "#F16529"
    on-primary-container: "#230600"
    secondary: "#FAB981"
    on-secondary: "#4C2700"
    secondary-container: "#683C0F"
    on-secondary-container: "#E7A872"
    tertiary: "#A6C8FF"
    on-tertiary: "#00315F"
    tertiary-container: "#3492FB"
    on-tertiary-container: "#001027"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#1D100C"
    on-background: "#F6DDD5"
    surface: "#1D100C"
    surface-dim: "#1D100C"
    surface-bright: "#453630"
    surface-container-lowest: "#170B07"
    surface-container-low: "#251914"
    surface-container: "#2A1C18"
    surface-container-high: "#352722"
    surface-container-highest: "#41312C"
    on-surface: "#F6DDD5"
    surface-variant: "#594139"
    on-surface-variant: "#E1BFB4"
    outline: "#A88A80"
    outline-variant: "#594139"
    inverse-surface: "#F6DDD5"
    inverse-on-surface: "#3C2D28"
    inverse-primary: "#A83900"
```

## Typography

**Red Hat Display** brings geometric confidence to page titles, table numbers, and KPI metrics. **Commissioner** handles all operational UI labels, guest notes, and reservation rows with high x-height legibility. **Red Hat Mono** renders booking codes, timestamps, and table capacities with crisp alignment.

```yaml
typography:
  display-lg:
    fontFamily: "Red Hat Display"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Red Hat Display"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Red Hat Display"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Red Hat Display"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.1px
  title-lg:
    fontFamily: "Red Hat Display"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Commissioner"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Commissioner"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.1px
```

## Layout & Spacing

The desktop command center uses a **Split Floor + Queue** fluid-height grid: a compact 64px top bar, a 300px left reservation queue, a flexible center floor-plan canvas, and a 320px right guest quick-peek inspector. Below `1024px`, panels stack or collapse into drawer tabs while preserving a strict 4px/8px spacing rhythm.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 16px
```

## Elevation & Depth

Hierarchy relies on **tonal surface layering** rather than heavy drop shadows or thick borders. The base canvas sits on `surface` (`#FFF8F6`), sidebars and floor zones step onto `surface-container-low` (`#FFF1EC`), and interactive cards lift onto `surface-container-lowest` (`#FFFFFF`) with subtle `1px` `outline-variant` hairlines only where interactive targets need crisp separation. Active selected tables and floating popovers use a soft warm ambient shadow (`0 4px 16px rgba(37, 25, 20, 0.08)`).

## Shapes

A **Pill & Card Hybrid** shape language balances friendly hospitality with structured data: primary CTAs, status chips, and filter pills use full pill radii (`9999px`), while floor-plan tables, reservation cards, and inspector panels use `14px` (`md`) or `16px` (`lg`) corners. Nested elements step down in radius (`8px` / `DEFAULT`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 14px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and responsive to match a busy host stand. Button and table-selection feedback lands within `120ms` (`ease-out`), while inspector panel updates and drawer transitions settle in `220ms` with a gentle deceleration curve. Nothing loops or pulses unless actively indicating an overdue reservation alert.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Warm, concise, and operational ("Table T4 ready for Elena Vance" rather than "Entity updated successfully").
- **Capitalisation:** Title Case for navigation items and primary buttons (`Seat Guest`, `New Booking`); Sentence case for guest notes, dietary tags, and empty states.
- **Terminology:** Use `Guest` (never Customer or Diner), `Booking` (never Appointment), `Covers` for headcount, and `Turn` for table turnover time.
- **Numbers & time:** 12-hour clock with AM/PM (`12:30 PM`), tabular numerals (`tabular-nums`) on all times, table numbers (`T1`–`T12`), and cover counts.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
