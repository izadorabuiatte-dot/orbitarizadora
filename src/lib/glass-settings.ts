/** User-chosen glass card color + opacity, saved in this browser and applied as CSS vars. */
export interface GlassSettings { tint: string; opacity: number }

export const GLASS_COLORS = [
  { name: "Branco", rgb: "255 255 255" },
  { name: "Lavanda", rgb: "226 214 255" },
  { name: "Rosa", rgb: "255 212 236" },
  { name: "Azul", rgb: "205 226 255" },
  { name: "Menta", rgb: "208 247 232" },
  { name: "Dourado", rgb: "255 236 196" },
] as const;

export const DEFAULT_GLASS: GlassSettings = { tint: "255 255 255", opacity: 0.78 };
const KEY = "astraplan-glass";

export function loadGlassSettings(): GlassSettings {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (v && typeof v.tint === "string" && typeof v.opacity === "number") return v;
  } catch { /* ignore */ }
  return DEFAULT_GLASS;
}

export function applyGlassSettings(s: GlassSettings) {
  const root = document.documentElement.style;
  root.setProperty("--glass-tint", s.tint);
  root.setProperty("--glass-opacity", String(Math.min(0.95, Math.max(0.3, s.opacity))));
}

export function saveGlassSettings(s: GlassSettings) {
  localStorage.setItem(KEY, JSON.stringify(s));
  applyGlassSettings(s);
}
