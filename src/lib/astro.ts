/**
 * Astrology engine — every chart number in the app comes from here.
 * Positions come from the Swiss Ephemeris (the engine behind astro.com),
 * tropical zodiac, Placidus houses.
 */
import type SwissEphType from "swisseph-wasm";

export const SIGNS = [
  "Áries", "Touro", "Gêmeos", "Câncer", "Leão", "Virgem",
  "Libra", "Escorpião", "Sagitário", "Capricórnio", "Aquário", "Peixes",
] as const;

export const PLANETS = [
  { key: "sun", id: 0, name: "Sol", glyph: "☉" },
  { key: "moon", id: 1, name: "Lua", glyph: "☽" },
  { key: "mercury", id: 2, name: "Mercúrio", glyph: "☿" },
  { key: "venus", id: 3, name: "Vênus", glyph: "♀" },
  { key: "mars", id: 4, name: "Marte", glyph: "♂" },
  { key: "jupiter", id: 5, name: "Júpiter", glyph: "♃" },
  { key: "saturn", id: 6, name: "Saturno", glyph: "♄" },
  { key: "uranus", id: 7, name: "Urano", glyph: "♅" },
  { key: "neptune", id: 8, name: "Netuno", glyph: "♆" },
  { key: "pluto", id: 9, name: "Plutão", glyph: "♇" },
] as const;

export const ASPECTS = [
  { name: "conjunção", angle: 0, orb: 3, glyph: "☌" },
  { name: "sextil", angle: 60, orb: 2, glyph: "⚹" },
  { name: "quadratura", angle: 90, orb: 3, glyph: "□" },
  { name: "trígono", angle: 120, orb: 3, glyph: "△" },
  { name: "oposição", angle: 180, orb: 3, glyph: "☍" },
] as const;

export interface Position { name: string; glyph: string; lon: number; retro?: boolean }
export interface NatalChart { points: Position[]; asc: number | null; mc: number | null; houses: number[] | null }
export interface Aspect { transit: Position; natal: Position; aspect: (typeof ASPECTS)[number]; orb: number }

let swePromise: Promise<SwissEphType> | null = null;
export function loadSwe(): Promise<SwissEphType> {
  if (!swePromise) {
    swePromise = (async () => {
      const { default: SwissEph } = await import("swisseph-wasm");
      const swe = new SwissEph();
      await swe.initSwissEph();
      return swe;
    })();
    swePromise.catch(() => { swePromise = null; });
  }
  return swePromise;
}

export const norm = (deg: number) => ((deg % 360) + 360) % 360;

export function signOf(lon: number) {
  const l = norm(lon);
  const idx = Math.floor(l / 30);
  const within = l - idx * 30;
  const d = Math.floor(within);
  const m = Math.floor((within - d) * 60);
  return { sign: SIGNS[idx], index: idx, degree: d, minute: m, label: `${d}°${String(m).padStart(2, "0")}' ${SIGNS[idx]}` };
}

/** Offset (minutes) of an IANA zone at a given UTC instant, using the browser's historical tz data. */
function tzOffsetMinutes(utcMs: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(new Date(utcMs));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - utcMs) / 60000);
}

/** Local wall-clock time in `timeZone` → UTC instant (handles DST / historical offsets). */
export function zonedToUtc(date: string, time: string, timeZone: string): Date {
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let utc = guess - tzOffsetMinutes(guess, timeZone) * 60000;
  utc = guess - tzOffsetMinutes(utc, timeZone) * 60000;
  return new Date(utc);
}

function julianDay(swe: SwissEphType, when: Date) {
  const hour = when.getUTCHours() + when.getUTCMinutes() / 60 + when.getUTCSeconds() / 3600;
  return swe.julday(when.getUTCFullYear(), when.getUTCMonth() + 1, when.getUTCDate(), hour);
}

function positionsAt(swe: SwissEphType, jd: number): Position[] {
  const flags = swe.SEFLG_SWIEPH | swe.SEFLG_SPEED;
  return PLANETS.map((p) => {
    const r = swe.calc_ut(jd, p.id, flags);
    return { name: p.name, glyph: p.glyph, lon: norm(r[0]), retro: r[3] < 0 };
  });
}

export interface BirthData { date: string; time: string; timeZone: string; lat: number; lon: number }

export async function computeNatal(b: BirthData): Promise<NatalChart> {
  const swe = await loadSwe();
  const jd = julianDay(swe, zonedToUtc(b.date, b.time, b.timeZone));
  const points = positionsAt(swe, jd);
  const h = swe.houses(jd, b.lat, b.lon, "P");
  return { points, asc: norm(h.ascmc[0]), mc: norm(h.ascmc[1]), houses: Array.from(h.cusps).slice(1, 13) };
}

/** Planet positions at local noon of `isoDate` in `timeZone`. */
export async function computeTransits(isoDate: string, timeZone: string): Promise<Position[]> {
  const swe = await loadSwe();
  return positionsAt(swe, julianDay(swe, zonedToUtc(isoDate, "12:00", timeZone)));
}

export const PHASES = [
  "Lua Nova", "Lua Crescente", "Quarto Crescente", "Crescente Gibosa",
  "Lua Cheia", "Minguante Gibosa", "Quarto Minguante", "Lua Minguante",
] as const;

/** Moon phase from the Sun–Moon elongation (0° = new, 180° = full). */
export function moonPhase(transits: Position[]) {
  const sun = transits[0].lon;
  const moon = transits[1].lon;
  const elong = norm(moon - sun);
  const idx = Math.floor(norm(elong + 22.5) / 45) % 8;
  const illumination = Math.round(((1 - Math.cos((elong * Math.PI) / 180)) / 2) * 100);
  return { name: PHASES[idx], elongation: elong, illumination };
}

/** Aspects transiting planets make to the natal points (plus Asc/MC), tightest first. */
export function transitAspects(transits: Position[], natal: NatalChart, limit = 5): Aspect[] {
  const targets: Position[] = [...natal.points];
  if (natal.asc != null) targets.push({ name: "Ascendente", glyph: "AC", lon: natal.asc });
  if (natal.mc != null) targets.push({ name: "Meio do Céu", glyph: "MC", lon: natal.mc });
  const found: Aspect[] = [];
  for (const t of transits) {
    for (const n of targets) {
      const diff = Math.abs(norm(t.lon - n.lon + 180) - 180);
      for (const a of ASPECTS) {
        const orb = Math.abs(diff - a.angle);
        if (orb <= a.orb) found.push({ transit: t, natal: n, aspect: a, orb });
      }
    }
  }
  return found.sort((a, b) => a.orb - b.orb).slice(0, limit);
}

export function describeAspect(a: Aspect) {
  return `${a.transit.name} em ${a.aspect.name} com seu ${a.natal.name}`;
}

/** Aspects between the day's transiting planets themselves (the sky of the day), tightest first. */
export function skyAspects(transits: Position[], limit = 4): Aspect[] {
  const found: Aspect[] = [];
  for (let i = 0; i < transits.length; i++) {
    for (let j = i + 1; j < transits.length; j++) {
      const diff = Math.abs(norm(transits[i].lon - transits[j].lon + 180) - 180);
      for (const a of ASPECTS) {
        const orb = Math.abs(diff - a.angle);
        if (orb <= a.orb) found.push({ transit: transits[i], natal: transits[j], aspect: a, orb });
      }
    }
  }
  return found.sort((a, b) => a.orb - b.orb).slice(0, limit);
}
