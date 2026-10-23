# Fix the card drag pick-up feel

## What I checked

I drove the planner in a real browser and measured the floating card while dragging. At pick-up the floating copy sits exactly on the card you grabbed and follows the pointer one-to-one (source card at x 37 / y 203, floating copy at x 77 / y 213 after a 40 x 10 px pointer move). So the *position* is correct — what reads as "starting somewhere else" is the pick-up and drop behaviour, not a coordinate bug:

- The floating copy appears instantly, with no lift from the card underneath, so it looks like a new object popping in rather than the card rising.
- The original card only dims to 50% and keeps its full height, so two cards are visible at once and the eye can't tell which one was picked up.
- On release the floating copy vanishes at once with no settle into its new slot.
- Each day column still carries a permanent `will-change: opacity, transform, filter` from the reveal animation, which keeps a stale compositing layer under the drag.

## What I'll change

1. **Lift from the card, not out of nowhere.** Render the drag preview through a portal on the page body and give it a short lift: slight scale up, stronger shadow, small tilt, easing in from the resting state over ~150 ms. It starts on the grabbed card's exact footprint.
2. **Make the origin read as a gap.** Replace the 50% dim with a dashed, empty placeholder of the same size in the original slot, so it's obvious which card is in the air.
3. **Settle on drop.** Add a drop animation so the floating card eases into its new slot instead of disappearing, and the placeholder closes.
4. **Clear the leftover compositing hint.** Drop `will-change` once a reveal group has finished animating, so drag layers are clean.
5. **Keep behaviour identical.** No change to reordering, cross-day moves, saved data, or the day totals.

## Technical notes

- `src/components/week-grid.tsx`: wrap `DragOverlay` with `createPortal` to `document.body`, set an explicit `dropAnimation` (duration ~180 ms, standard easing), and add the lift transform/shadow on the overlay card.
- `src/components/event-card.tsx`: while `isDragging`, render the placeholder treatment (dashed border, transparent content) instead of `opacity-50`.
- `src/motion.css`: scope `will-change` to `.reveal-group:not([data-revealed="true"]) > .reveal` so it is dropped after reveal.
- Verify by re-running the browser drag measurement plus a screenshot mid-drag, then the build.
