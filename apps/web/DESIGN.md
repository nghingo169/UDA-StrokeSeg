---
name: UDA-StrokeSeg
description: A low-glare dark reading desk for acute-stroke MRI sign-off.
colors:
  desk: "#0E0F11"
  surface: "#161719"
  raised: "#202124"
  login-card: "#1B2025"
  hero-light: "#263540"
  scan: "#000000"
  text: "#F2F4F1"
  muted: "#C4C6C3"
  divider: "#3A3B3E"
  control-edge: "#777A81"
  action: "#7CC4F2"
  action-hover: "#A5D8F8"
  action-ink: "#10151A"
  accent: "#7CC4F2"
  caution: "#F5C451"
  active: "#33363C"
  mask: "#61B8BE"
  mask-rim: "#57969B"
  urgent: "#E1A29B"
  urgent-surface: "#38292B"
  warning: "#F5C451"
  warning-surface: "#332D24"
  success: "#A9C5AD"
  success-surface: "#243229"
typography:
  display:
    fontFamily: "Be Vietnam Pro, Segoe UI, sans-serif"
    fontSize: "36px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Be Vietnam Pro, Segoe UI, sans-serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Be Vietnam Pro, Segoe UI, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Be Vietnam Pro, Segoe UI, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  label:
    fontFamily: "Be Vietnam Pro, Segoe UI, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0em"
  mono:
    fontFamily: "Be Vietnam Pro, ui-monospace, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0em"
    fontFeature: "zero"
rounded:
  xs: "4px"
  sm: "6px"
  md: "8px"
  panel: "8px"
  lg: "12px"
spacing:
  space-1: "4px"
  space-2: "8px"
  space-3: "12px"
  space-4: "16px"
  space-5: "24px"
  space-6: "32px"
  space-7: "48px"
  space-8: "64px"
  space-9: "96px"
components:
  button-primary:
    backgroundColor: "{colors.action}"
    textColor: "{colors.action-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0 13px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.action-hover}"
    textColor: "{colors.action-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0 13px"
    height: "40px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0 13px"
    height: "40px"
  input-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "9px 10px"
    height: "40px"
  chip-info:
    backgroundColor: "{colors.active}"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
    height: "24px"
  card-panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.panel}"
    padding: "16px"
  nav-item:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0 11px"
    height: "46px"
  nav-item-active:
    backgroundColor: "{colors.active}"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "0 11px"
    height: "46px"
  data-figure:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.mono}"
    rounded: "{rounded.sm}"
    padding: "0"
    height: "24px"
  imaging-viewport:
    backgroundColor: "{colors.scan}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
---

# Design System: UDA-StrokeSeg

> [Shared design tokens](.impeccable/design-tokens.md) are the source of truth. [design-tokens.css](src/styles/design-tokens.css) supplies the values to the public landing and workspace. The values above support design tooling.

## Overview

The reading desk uses one obsidian palette across landing, sign-in, and the clinical and operations workspaces. The MRI well is black. The surrounding controls have opaque, closely related surfaces with soft text and quiet dividers.

## Colors

### Primary
- Blue marks primary actions, focus, and active navigation. Primary buttons use the action ink and lighten on hover. Secondary buttons use neutral surfaces.

### Secondary
- Amber is reserved for warnings. Pair warning, urgent, and success tones with a visible label.
- Teal contour and rim identify the mask and adjacent voxels in the MRI viewer. Use the related teal for controls tied directly to overlay visibility.

### Neutral
- The desk, panels, and raised surfaces use distinct charcoal tones. The MRI well is black.
- Use secondary text for metadata and short notes. Dividers separate regions and table rows. Use the stronger control edge where a field boundary matters.
- The neutral active fill marks selection. Keep the selected label or state visible.

## Typography

Be Vietnam Pro is the interface typeface. Use 400, 500 and 600 for text, controls and headings. The shared token specification defines display, page, section, body, compact and label sizes. Use sentence case and established abbreviations such as MRI, DWI, ADC, FLAIR, NIHSS and PACS.

Be Vietnam Pro uses tabular numerals and a slashed zero. Apply it to identifiers, timestamps, slice positions, volume, Dice similarity and volume change. Use Be Vietnam Pro for the labels around these values.

## Layout

Use the shared spacing scale for row, section and page rhythm. Dense tables and the weekly schedule can scroll within their own regions on narrow screens.

- Worklist. Keep search, priority filters and sort in one row that wraps. Give each study a keyboard-accessible action and use real case details in the adjacent summary.
- Reading Station. Give the MRI the largest column, with mask tools in a narrow rail and the note in a separate reading column. Keep the diagnostic toolbar, slice navigation and sign-off actions within reach. At narrow widths, stack the clinical note after the image.
- Consultation. Keep the shared image and the discussion or decision panel separate. Label the room and its state before offering meeting actions.
- HoD and IT. Lead with workload or operational exceptions. Keep filtered tables and secondary metrics below these priorities.
- Schedule. Keep the time scale aligned with the week grid. The week grid can scroll horizontally within its own region on phones.
- Login. Place the HRM action, account form and password recovery together in the landing hero. Put the sign-in card beside the copy on wide screens and below it on narrow screens.

## Shapes

Controls have a 1px edge and 6px radius. Panels have an 8px radius. Standard controls are 40px high and touch targets are 44px.

## Components

### States and motion

Loading, error, empty, and success are distinct. Show queue totals after the request succeeds. Errors retain an available retry action where the view supports it.

A clinical note starts as Draft, moves to Editing when changed, and is Clinician verified after sign-off succeeds. Show the original suggestion as a disclosure. Keep warnings about missing imaging or empty masks next to the relevant state.

Workspace panels, notices and drawers use short 180 ms GSAP fades with `power2.out`. Focus is immediate. MRI pixels, sequence and slice controls, segmentation overlays, typing and measurements update directly. Reduced motion uses immediate state changes.

### Public landing hero

Login defines the shared palette in `src/styles/design-tokens.css`. Use the `--ds-*` tokens directly. The page uses #161719, the canvas #0E0F11 and opaque cards #202124. Primary actions and keyboard focus use #7CC4F2, hover #A5D8F8 and action text #10151A. Text uses #F2F4F1 and #C4C6C3. Dividers use #3A3B3E and control edges #777A81.

Only the public hero uses the #263540 spotlight. Its login card uses #1B2025 at 82% opacity, a 1px #F2F4F1 edge at 8%, 16px backdrop blur and a 28px radius. Input fill uses 60% canvas. Disabled actions mix 40% action blue with the page surface. Preserve local Be Vietnam Pro sizes and weights. Login labels use 0.875rem at 500, inputs 1rem at 500, and primary actions 0.94rem at 600. Do not apply these component sizes globally.

Place the scanner image behind the hero and move the login card below the hero copy on narrow screens. “Watch the story” scrolls to the Workflow heading and focuses it. Stagger the three workflow cards as they enter, draw the connecting line on scroll, and use Flip to keep the selected card's expansion continuous. Use a short one-time reveal for other cards and 250 ms for FAQ answers. Limit MRI artwork parallax to fine pointers and settle it when sign-in has focus. Reduced motion uses instant scrolling, visible content and immediate disclosure changes.

## Shared workspace geometry

Use a 248px desktop sidebar. The context action is a pill. The active item and context card share --ds-selection-fill (20% action blue over canvas) and --ds-selection-edge (64% action blue over canvas). A 1px edge and a text label keep selection identifiable. The meeting panel and consultation details use --ds-meeting-width (400px). Preserve explicit drag resizing and reset to the token on double click. Narrow screens stack the panel. Use the sketch only for structure, dimensions and copy.
