import { norm } from "@/lib/astro";

export const MANDALA_SIZE = 720;
export const MANDALA_CENTER = 360;

export const R_OUTER_FRAME = 352;
export const R_TRANSIT_RING = 324;
export const R_TRANSIT_DOT = 296;
export const R_ZODIAC_OUTER = 294;
export const R_ZODIAC_GLYPH = 273;
export const R_ZODIAC_INNER = 252;
export const R_ECLIPTIC_RING = 242;
export const R_NATAL_RING = 200;
export const R_HOUSE_LABEL = 160;
export const R_CORE = 144;

export const ELEMENT_THEME = {
  Fogo: {
    fill: "rgba(251, 146, 60, 0.08)",
    stroke: "rgba(253, 186, 116, 0.55)",
    text: "#fdba74",
  },
  Terra: {
    fill: "rgba(52, 211, 153, 0.07)",
    stroke: "rgba(110, 231, 183, 0.5)",
    text: "#6ee7b7",
  },
  Ar: {
    fill: "rgba(56, 189, 248, 0.08)",
    stroke: "rgba(125, 211, 252, 0.55)",
    text: "#7dd3fc",
  },
  Água: {
    fill: "rgba(167, 139, 250, 0.09)",
    stroke: "rgba(196, 181, 253, 0.55)",
    text: "#c4b5fd",
  },
} as const;

export const ASPECT_STYLE: Record<
  string,
  { color: string; glow: string; dash?: string; kind: "harmônico" | "tenso" | "conjunção" }
> = {
  conjunção: {
    color: "#fbbf24",
    glow: "rgba(251, 191, 36, 0.72)",
    kind: "conjunção",
  },
  sextil: {
    color: "#38bdf8",
    glow: "rgba(56, 189, 248, 0.65)",
    kind: "harmônico",
  },
  trígono: {
    color: "#22d3ee",
    glow: "rgba(34, 211, 238, 0.68)",
    kind: "harmônico",
  },
  quadratura: {
    color: "#fb7185",
    glow: "rgba(251, 113, 133, 0.68)",
    dash: "5 3",
    kind: "tenso",
  },
  oposição: {
    color: "#fb923c",
    glow: "rgba(251, 146, 60, 0.68)",
    dash: "8 3.5",
    kind: "tenso",
  },
};

/** astro.com projection: Ascendant anchored at 9 o'clock (180° left in SVG), zodiac advances counterclockwise. */
export function lonToSvgDeg(lon: number, originLon: number): number {
  return 180 - (norm(lon) - norm(originLon));
}

export function polar(lon: number, radius: number, originLon: number) {
  const deg = lonToSvgDeg(lon, originLon);
  const rad = (deg * Math.PI) / 180;
  return {
    x: MANDALA_CENTER + radius * Math.cos(rad),
    y: MANDALA_CENTER + radius * Math.sin(rad),
    deg,
  };
}

/** Counterclockwise annular wedge between startLon and endLon. */
export function sectorArcPath(
  rInner: number,
  rOuter: number,
  startLon: number,
  endLon: number,
  originLon: number,
): string {
  const span = norm(endLon - startLon);
  const large = span > 180 ? 1 : 0;
  const o1 = polar(startLon, rOuter, originLon);
  const o2 = polar(endLon, rOuter, originLon);
  const i2 = polar(endLon, rInner, originLon);
  const i1 = polar(startLon, rInner, originLon);
  return [
    `M ${o1.x.toFixed(2)} ${o1.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${large} 0 ${o2.x.toFixed(2)} ${o2.y.toFixed(2)}`,
    `L ${i2.x.toFixed(2)} ${i2.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${large} 1 ${i1.x.toFixed(2)} ${i1.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function signedCircularDiff(target: number, current: number): number {
  return ((target - current + 540) % 360) - 180;
}

export interface SpreadItem<T> {
  item: T;
  lon: number;
  displayLon: number;
}

/**
 * Separates closely clustered planet glyphs along the circle while preserving ecliptic order
 * and drawing leader ticks back to each planet's true degree.
 */
export function spreadLongitudes<T extends { lon: number }>(
  items: T[],
  minSepDeg: number,
): SpreadItem<T>[] {
  if (items.length === 0) return [];
  const sorted = [...items].sort((a, b) => norm(a.lon) - norm(b.lon));
  const n = sorted.length;
  const angles = sorted.map((it) => norm(it.lon));

  for (let iter = 0; iter < 65; iter++) {
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      const gap = norm(angles[next] - angles[i]);
      if (gap < minSepDeg) {
        const push = (minSepDeg - gap) * 0.45;
        angles[i] = norm(angles[i] - push);
        angles[next] = norm(angles[next] + push);
      }
    }
    for (let i = 0; i < n; i++) {
      angles[i] = norm(angles[i] + signedCircularDiff(norm(sorted[i].lon), angles[i]) * 0.14);
    }
  }

  return sorted.map((item, i) => ({
    item,
    lon: norm(item.lon),
    displayLon: angles[i],
  }));
}

/** Counterclockwise midpoint longitude between startLon and endLon. */
export function arcMidpointLon(startLon: number, endLon: number): number {
  const span = norm(endLon - startLon);
  return norm(startLon + span / 2);
}
