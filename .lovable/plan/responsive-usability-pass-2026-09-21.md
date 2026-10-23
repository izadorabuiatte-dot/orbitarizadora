# Responsive usability pass

## Goal
Keep the existing Study Planner design intact while making every current feature readable and usable on phones, tablets, and desktops.

## Changes
- Preserve the teal canvas, glass day columns, event-card styling, typography, wording, and desktop seven-day grid.
- Make the top bar adapt to narrow screens so the app name and Print, Copy, and Clear actions remain tappable without crowding or clipping.
- Scale and reflow the week heading controls so the date, previous/next arrows, and Today button fit cleanly at every width.
- Below the desktop breakpoint, keep the same seven day columns but place them in a horizontal, touch-scrollable row with readable fixed widths and snap alignment:
  - phone: approximately one day at a time with the next day partially visible
  - tablet: multiple readable days visible at once
  - desktop: unchanged seven-column overview
- Keep cards, titles, badges, totals, empty-day click targets, menus, and drag handles at usable sizes instead of allowing columns to collapse.
- Make the add/edit sheet, duration choices, footer buttons, and confirmation dialogs fit short and narrow screens without overflow.
- Preserve drag-and-drop behavior, including movement between days, and verify horizontal scrolling does not interfere with touch interaction.
- Keep the welcome screen composition unchanged while checking its spacing and marquee clipping on narrow and short screens.

## Verification
- Test first-run and populated states at phone, tablet, laptop, and wide-desktop sizes.
- Test week navigation, adding/editing/deleting events, toolbar actions, horizontal day scrolling, and drag-and-drop.
- Check for horizontal page overflow, clipped text, overlapping controls, and undersized touch targets.
- Confirm reduced-motion behavior still works, then verify the preview typecheck/build log is clean.

## Technical details
- Limit changes to responsive classes and small presentation wrappers in the existing planner components; do not change the data model, copy, color system, or feature set.
- Keep the existing desktop breakpoint behavior and use overflow containment plus scroll snapping only for narrower layouts.
- Use existing semantic tokens and design-system controls throughout.
