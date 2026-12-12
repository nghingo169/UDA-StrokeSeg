---
name: UDA-StrokeSeg
description: A low-glare dark reading desk for acute-stroke MRI sign-off.
colors:
  desk: "#1C1D20"
  surface: "#222326"
  raised: "#2A2B2F"
  scan: "#000000"
  text: "#F2F4F1"
  muted: "#A7A9A8"
  divider: "#3B3D42"
  control-edge: "#777A81"
  action: "#D7DBD8"
  action-hover: "#E7EAE7"
  action-ink: "#161718"
  accent: "#F5C451"
  active: "#33363C"
  mask: "#61B8BE"
  mask-rim: "#57969B"
  urgent: "#E1A29B"
  urgent-surface: "#38292B"
  warning: "#D6BD85"
  warning-surface: "#332D24"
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
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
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
  space-5: "20px"
  space-6: "24px"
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

The reading desk uses one obsidian palette across the landing page, Worklist, Reading Station, Consultation and Schedule. The MRI well is black. The surrounding controls have opaque, closely related surfaces with soft text and quiet dividers.

## Colors

- Desk #1C1D20, panel #222326 and raised surface #2A2B2F. The imaging well uses #000000 at full coverage.
- Text #F2F4F1 and secondary text #A7A9A8. Use the secondary ink for metadata and short notes.
- Divider #3B3D42 separates regions and table rows. The stronger #777A81 edge defines input boundaries.
- Primary action #D7DBD8 with #161718 ink. Hover moves to #E7EAE7. Secondary actions use neutral surfaces.
- Amber #F5C451 marks focus and active navigation details. Selection uses the neutral #33363C surface.
- Mask #61B8BE and rim #57969B differentiate the initial mask and adjacent voxels. The extent view shows geometry. Preserving the source MRI pixels and orientation labels takes priority.
- Urgent and warning text use muted salmon and amber on their dedicated dark fills. Keep the written state visible.

## Typography

Be Vietnam Pro is the interface typeface. Use 400, 500 and 600 for text, controls and headings. The shared token specification defines display, page, section, body, compact and label sizes. Use sentence case and established abbreviations such as MRI, DWI, ADC, FLAIR, NIHSS and PACS.

IBM Plex Mono uses tabular numerals and a slashed zero. Apply it to identifiers, timestamps, slice positions, volume, Dice similarity and volume change. Use Be Vietnam Pro for the labels around these values.

## Layout

Use the shared spacing scale of 4, 8, 12, 16, 24, 32, 48, 64 and 96px. Controls have a 1px edge and 6px radius. Panels have an 8px radius. Standard controls are 40px high and touch targets are 44px.

- Worklist. Keep search, priority filters and sort in one row that wraps. Give each study a keyboard-accessible action and use real case details in the adjacent summary.
- Reading Station. Give the MRI the largest column, with mask tools in a narrow rail and the note in a separate reading column. Keep the diagnostic toolbar, slice navigation and sign-off actions within reach. At narrow widths, stack the clinical note after the image.
- Consultation. Keep the shared image and the discussion or decision panel separate. Label the room and its state before offering meeting actions.
- Schedule. Keep the time scale aligned with the week grid. The week grid can scroll horizontally within its own region on phones.
- Login. Use the same desk colors. Display the HRM action, the direct account form and password recovery in one panel, with the research MRI samples beside it at desktop widths.

## States and motion

A clinical note starts as Draft, moves to Editing when changed, and is Clinician verified after sign-off succeeds. Show the original suggestion as a disclosure. Keep warnings about missing imaging or empty masks next to the relevant state.

Use a visible focus outline. Pause decorative motion and reserve animation for indeterminate progress, with a static alternative under reduced motion. Use flat surfaces, subtle borders and spacing to organize the work.


## Public landing hero

The public landing page shares the obsidian palette and Be Vietnam Pro with the workspace. Its MRI spotlight image moves above the copy on narrow screens. “Watch the story” opens a text walkthrough with three steps, and “Get started” focuses the workspace sign-in panel. The hero respects reduced motion.
