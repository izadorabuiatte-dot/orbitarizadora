import { palette, type Hue, type Shade } from "@/lib/palette";

/**
 * Card theme variants — the source of truth for how a card's screen is colored.
 *
 * Each variant is `{ backgroundColor, textColor }` given as token names (e.g.
 * "blueBright" → palette.blue.bright). The screen fills `backgroundColor` with
 * `textColor` text; the flip tile INVERTS this (tile bg = textColor, tile text
 * = backgroundColor) — which is why, on a `blue-bright` card, the screen is
 * blue (#0388FF) and the tiles are pale blue (#DCE5FF) with blue text.
 */
export const cardThemeTokens = {
  "pink-dark": { backgroundColor: "pinkDark", textColor: "pinkLight" },
  "pink-light": { backgroundColor: "pinkLight", textColor: "purpleDark" },
  "pink-darker-vivid": { backgroundColor: "pinkDarker", textColor: "pinkBright" },
  "pink-vivid-white": { backgroundColor: "pinkBright", textColor: "pinkDarker" },
  "pink-pastel-dark": { backgroundColor: "pinkPastel", textColor: "pinkDark" },
  "purple-darker-vivid": { backgroundColor: "purpleDarker", textColor: "purpleLight" },
  "purple-vivid-darker": { backgroundColor: "purpleLight", textColor: "purpleDark" },
  "purple-light-dark": { backgroundColor: "purplePastel", textColor: "purpleDark" },
  "blue-light": { backgroundColor: "bluePastel", textColor: "blueDark" },
  "blue-bright": { backgroundColor: "blueBright", textColor: "bluePastel" },
  "blue-dark": { backgroundColor: "blueDark", textColor: "bluePastel" },
  "blue-darker-vivid": { backgroundColor: "blueDarker", textColor: "blueBright" },
  "blue-dark-light": { backgroundColor: "blueDark", textColor: "blueLight" },
  "blue-vivid-pastel": { backgroundColor: "bluePastel", textColor: "blueDark" },
  "green-dark": { backgroundColor: "greenDark", textColor: "greenPastel" },
  "green-light": { backgroundColor: "greenPastel", textColor: "greenDark" },
  "green-darker-vivid": { backgroundColor: "greenDarker", textColor: "greenBright" },
  "green-vivid-darker": { backgroundColor: "greenBright", textColor: "greenDark" },
  "green-pastel-darker": { backgroundColor: "greenPastel", textColor: "greenDark" },
  "orange-light": { backgroundColor: "orangePastel", textColor: "orangeDark" },
  "orange-bright": { backgroundColor: "orangeBright", textColor: "yellowPastel" },
  "orange-darker-bright": { backgroundColor: "orangeDarker", textColor: "orangeBright" },
  "orange-bright-darker": { backgroundColor: "orangeBright", textColor: "orangeDarker" },
  "orange-light-dark": { backgroundColor: "orangePastel", textColor: "orangeDark" },
  "yellow-darker-bright": { backgroundColor: "yellowDarker", textColor: "yellowBright" },
  "yellow-bright-darker": { backgroundColor: "yellowBright", textColor: "yellowDarker" },
  "yellow-pastel-bright": { backgroundColor: "yellowLight", textColor: "yellowDark" },
  "red-darker-vivid": { backgroundColor: "redDarker", textColor: "redBright" },
  "red-vivid-darker": { backgroundColor: "redBright", textColor: "redDarker" },
  "red-pastel-vivid": { backgroundColor: "redPastel", textColor: "redDark" },
} as const;

export type CardThemeName = keyof typeof cardThemeTokens;

/**
 * Default theme per card type. The card author can override the color; e.g. the
 * sample flip-cards screen ships `green-darker-vivid` but is recolored
 * `blue-bright` in the gallery.
 */
export const cardTypeDefaultTheme = {
  "flip-cards": "green-darker-vivid",
  "matrix": "green-darker-vivid",
  "question-card": "blue-darker-vivid",
  "homework": "blue-darker-vivid",
  "spin-the-wheel": "blue-darker-vivid",
  "poll": "purple-vivid-darker",
  "sliding-scale": "blue-light",
  "reflections": "orange-bright-darker",
  "survey-card": "blue-dark-light",
  "stupid-questions": "pink-darker-vivid",
} as const;

/** Resolve a camelCase token name ("blueBright", "purpleDark") to its hex. */
export function resolveToken(name: string): string {
  if (name === "white") return palette.primitives.white;
  if (name === "black") return palette.primitives.black;
  const i = name.search(/[A-Z]/);
  const hue = name.slice(0, i) as Hue;
  const shade = (name[i].toLowerCase() + name.slice(i + 1)) as Shade;
  return palette[hue][shade];
}

export interface ResolvedCardTheme {
  /** Screen background (and flip tile TEXT). */
  background: string;
  /** Screen text (and flip tile BACKGROUND). */
  textColor: string;
}

/** Resolve a variant name to its `home` theme hex colors. */
export function cardTheme(name: CardThemeName): ResolvedCardTheme {
  const t = cardThemeTokens[name];
  return { background: resolveToken(t.backgroundColor), textColor: resolveToken(t.textColor) };
}
