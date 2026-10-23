/**
 * Motion presets — the reveal-animation options the model picks ONE from per
 * template app (like tints, but for movement, one motion per app).
 *
 * This is the typed contract (names + labels + a one-line hint for pickers). The
 * runtime values live in `motion.css` as `[data-motion="<name>"]` CSS custom
 * properties; set `data-motion` on the app root to apply one. `Reveal` /
 * `RevealItem` read those tokens and cascade content in on scroll. Default `rise`.
 */
export const motions = {
  rise: { label: "Rise", hint: "Fade + slide up — the confident default" },
  fade: { label: "Fade", hint: "Opacity only — calm and minimal" },
  slide: { label: "Slide", hint: "Fade + glide in from the side" },
  scale: { label: "Scale", hint: "Fade + a subtle zoom-in" },
  blur: { label: "Blur", hint: "Fade + focus-pull from soft blur" },
} as const;

export type MotionName = keyof typeof motions;
