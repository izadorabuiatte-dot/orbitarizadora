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

export type ZodiacElement = "Fogo" | "Terra" | "Ar" | "Água";
export const SIGN_ELEMENTS: readonly ZodiacElement[] = [
  "Fogo", "Terra", "Ar", "Água",
  "Fogo", "Terra", "Ar", "Água",
  "Fogo", "Terra", "Ar", "Água",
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
  { key: "north_node", id: 11, name: "Nodo Norte", glyph: "☊" },
] as const;

export const ASPECTS = [
  { name: "conjunção", angle: 0, orb: 3, glyph: "☌" },
  { name: "sextil", angle: 60, orb: 2, glyph: "⚹" },
  { name: "quadratura", angle: 90, orb: 3, glyph: "□" },
  { name: "trígono", angle: 120, orb: 3, glyph: "△" },
  { name: "oposição", angle: 180, orb: 3, glyph: "☍" },
] as const;

export interface Position { name: string; glyph: string; lon: number; retro?: boolean; retroPeriod?: { start: Date; end: Date } }
export interface NatalChart { points: Position[]; asc: number | null; mc: number | null; houses: number[] | null }
export interface Aspect { transit: Position; natal: Position; aspect: (typeof ASPECTS)[number]; orb: number; timing?: AspectTiming | null }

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
  return {
    sign: SIGNS[idx],
    element: SIGN_ELEMENTS[idx],
    index: idx,
    degree: d,
    minute: m,
    label: `${d}°${String(m).padStart(2, "0")}' ${SIGNS[idx]}`,
  };
}

/** Determine which Placidus house (1..12) an ecliptic longitude falls into. */
export function houseOfLon(lon: number, houses: number[] | null | undefined): number | null {
  if (!houses || houses.length < 12) return null;
  const l = norm(lon);
  for (let i = 0; i < 12; i++) {
    const start = norm(houses[i]);
    const end = norm(houses[(i + 1) % 12]);
    const span = norm(end - start);
    const offset = norm(l - start);
    if (offset < span) return i + 1;
  }
  return 1;
}

/** Offset (minutes) of an IANA zone at a given UTC instant, using the browser's historical tz data. */
function tzOffsetMinutes(utcMs: number, timeZone: string): number {
  const safeMs = Number.isFinite(utcMs) ? utcMs : Date.now();
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(new Date(safeMs));
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
    const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
    return Number.isFinite(asUtc) ? Math.round((asUtc - safeMs) / 60000) : 0;
  } catch {
    return 0;
  }
}

/** Local wall-clock time in `timeZone` → UTC instant (handles DST / historical offsets). */
export function zonedToUtc(date: string, time: string, timeZone: string): Date {
  const [y, mo, d] = (date || "").split("-").map(Number);
  const [h, mi] = (time || "12:00").split(":").map(Number);
  if (!Number.isFinite(y) || !Number.isFinite(mo) || !Number.isFinite(d)) {
    return new Date();
  }
  const safeH = Number.isFinite(h) ? h : 12;
  const safeMi = Number.isFinite(mi) ? mi : 0;
  const guess = Date.UTC(y, mo - 1, d, safeH, safeMi);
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
    return { name: p.name, glyph: p.glyph, lon: norm(r[0]), retro: p.id <= 9 && r[3] < 0 };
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

/** Planet positions at any local wall-clock `isoDate` + `time` ("HH:MM") in `timeZone`. */
export async function computeTransitsAt(isoDate: string, time: string, timeZone: string): Promise<Position[]> {
  const swe = await loadSwe();
  const safeTime = /^\d{2}:\d{2}$/.test(time) ? time : "12:00";
  return positionsAt(swe, julianDay(swe, zonedToUtc(isoDate, safeTime, timeZone)));
}

/** Current local wall-clock `{ date: "YYYY-MM-DD", time: "HH:MM" }` in `timeZone`. */
export function currentWallClock(timeZone: string, now = new Date()): { date: string; time: string } {
  const safeNow = Number.isFinite(now.getTime()) ? now : new Date();
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).formatToParts(safeNow);
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
    return {
      date: `${get("year")}-${get("month")}-${get("day")}`,
      time: `${get("hour")}:${get("minute")}`,
    };
  } catch {
    return {
      date: safeNow.toISOString().slice(0, 10),
      time: safeNow.toISOString().slice(11, 16),
    };
  }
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

export function describeSkyAspect(a: Aspect) {
  return `${a.transit.name} em ${a.aspect.name} com ${a.natal.name}`;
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

export interface AspectTiming { start: Date; exact: Date; end: Date }

const JD_UNIX = 2440587.5;
const jdToDate = (jd: number) => new Date((jd - JD_UNIX) * 86400000);
const dateToJd = (d: Date) => d.getTime() / 86400000 + JD_UNIX;

/**
 * When an aspect enters orb, becomes exact and leaves orb, around `around`.
 * Works for sky aspects (both planets move) and natal ones (pass `fixedLon`).
 */
const timingCache = new Map<string, AspectTiming[]>();
export async function aspectTiming(a: Aspect, around: Date, fixedLon?: number): Promise<AspectTiming | null> {
  const ck = `${a.transit.name}|${a.aspect.name}|${fixedLon ?? a.natal.name}`;
  const hit = timingCache.get(ck)?.find((t) => t.start <= around && around <= t.end);
  if (hit) return hit;
  const res = await computeAspectTiming(a, around, fixedLon);
  if (res) timingCache.set(ck, [...(timingCache.get(ck) ?? []), res]);
  return res;
}

async function computeAspectTiming(a: Aspect, around: Date, fixedLon?: number): Promise<AspectTiming | null> {
  const swe = await loadSwe();
  const idOf = (name: string) => PLANETS.find((p) => p.name === name)?.id;
  const id1 = idOf(a.transit.name);
  const id2 = fixedLon == null ? idOf(a.natal.name) : undefined;
  if (id1 == null || (fixedLon == null && id2 == null)) return null;
  const lonAt = (jd: number, id: number) => swe.calc_ut(jd, id, swe.SEFLG_SWIEPH)[0];
  const orbAt = (jd: number) => {
    const l2 = fixedLon ?? lonAt(jd, id2!);
    const diff = Math.abs(norm(lonAt(jd, id1) - l2 + 180) - 180);
    return Math.abs(diff - a.aspect.angle);
  };
  const inOrb = (jd: number) => orbAt(jd) <= a.aspect.orb;
  const t0 = dateToJd(around);
  if (!inOrb(t0)) return null;
  const moon = a.transit.name === "Lua" || a.natal.name === "Lua";
  const step = moon ? 1 / 24 : 0.25;
  const maxSteps = moon ? 24 * 6 : 4 * 800;
  const edge = (dir: 1 | -1) => {
    let inside = t0;
    for (let i = 1; i <= maxSteps; i++) {
      const t = t0 + dir * i * step;
      if (!inOrb(t)) {
        let lo = inside, hi = t; // bisect to ~1 minute
        while (Math.abs(hi - lo) > 1 / 1440) { const mid = (lo + hi) / 2; if (inOrb(mid)) lo = mid; else hi = mid; }
        return lo;
      }
      inside = t;
    }
    return inside;
  };
  const start = edge(-1), end = edge(1);
  // exact: scan the window, then refine around the minimum
  let best = t0, bestOrb = orbAt(t0);
  const n = 400, w = (end - start) / n;
  for (let i = 0; i <= n; i++) { const t = start + i * w; const o = orbAt(t); if (o < bestOrb) { bestOrb = o; best = t; } }
  let lo = Math.max(start, best - w), hi = Math.min(end, best + w);
  for (let i = 0; i < 60; i++) {
    const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
    if (orbAt(m1) < orbAt(m2)) hi = m2; else lo = m1;
  }
  return { start: jdToDate(start), exact: jdToDate((lo + hi) / 2), end: jdToDate(end) };
}

/** "28/10 14:32" style label in the user's timezone. */
export function formatWhen(d: Date) {
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(d);
}

export function formatDuration(ms: number) {
  const h = Math.round(ms / 3600000);
  if (h < 48) return `${h} h`;
  const d = Math.floor(h / 24), rh = h % 24;
  return rh ? `${d} dias e ${rh} h` : `${d} dias`;
}

const retroCache = new Map<string, { start: Date; end: Date }[]>();
/** Station retrograde → station direct dates for the retrograde period containing `around`. */
export async function retroPeriod(name: string, around: Date): Promise<{ start: Date; end: Date } | null> {
  const hit = retroCache.get(name)?.find((r) => r.start <= around && around <= r.end);
  if (hit) return hit;
  const id = PLANETS.find((p) => p.name === name)?.id;
  if (id == null) return null;
  const swe = await loadSwe();
  const speed = (jd: number) => swe.calc_ut(jd, id, swe.SEFLG_SWIEPH | swe.SEFLG_SPEED)[3];
  const t0 = dateToJd(around);
  if (speed(t0) >= 0) return null;
  const edge = (dir: 1 | -1) => {
    let inside = t0;
    for (let i = 1; i <= 400; i++) {
      const t = t0 + dir * i;
      if (speed(t) >= 0) {
        let lo = inside, hi = t;
        while (Math.abs(hi - lo) > 1 / 1440) { const m = (lo + hi) / 2; if (speed(m) < 0) lo = m; else hi = m; }
        return lo;
      }
      inside = t;
    }
    return inside;
  };
  const res = { start: jdToDate(edge(-1)), end: jdToDate(edge(1)) };
  retroCache.set(name, [...(retroCache.get(name) ?? []), res]);
  return res;
}

/** Fills `timing` on each aspect and `retroPeriod` on retrograde planets. Natal aspects pass natal=true. */
export async function enrichTimings(transits: Position[], aspects: Aspect[], around: Date, natal = false) {
  for (const a of aspects) a.timing = await aspectTiming(a, around, natal ? a.natal.lon : undefined).catch(() => null);
  for (const t of transits) if (t.retro) t.retroPeriod = (await retroPeriod(t.name, around).catch(() => null)) ?? undefined;
}

export function formatShort(d: Date) {
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(d);
}

/* ---------- Day highlights: only what *happens* on a given day ---------- */
export interface DayHighlights {
  retroStarts: { name: string; glyph: string; at: Date }[];
  ingresses: { name: string; glyph: string; sign: string; at: Date }[];
  exact: { a: string; ag: string; b: string; label: string; at: Date } | null;
}
const FAST = ["Sol", "Lua", "Mercúrio", "Vênus", "Marte"];
/** Fast (personal) planets vs slow (generational) ones — used to split the day's predictions. */
export const isFastPlanet = (name: string) => FAST.includes(name);
const ASPECT_WEIGHT: Record<string, number> = { conjunção: 5, oposição: 4, quadratura: 4, trígono: 3, sextil: 2 };

/**
 * For the local day `isoDate`: planets that turn retrograde, Sun/Moon sign
 * ingresses, and the single most important exact aspect of a fast planet
 * (to the natal chart when given, otherwise to another planet in the sky).
 */
export async function dayHighlights(isoDate: string, timeZone: string, natal?: NatalChart | null): Promise<DayHighlights> {
  const swe = await loadSwe();
  const startJd = dateToJd(zonedToUtc(isoDate, "00:00", timeZone));
  const lon = (jd: number, id: number) => norm(swe.calc_ut(jd, id, swe.SEFLG_SWIEPH | swe.SEFLG_SPEED)[0]);
  const spd = (jd: number, id: number) => swe.calc_ut(jd, id, swe.SEFLG_SWIEPH | swe.SEFLG_SPEED)[3];
  const bisect = (f: (jd: number) => boolean, lo: number, hi: number) => {
    while (hi - lo > 1 / 1440) { const m = (lo + hi) / 2; if (f(m) === f(lo)) lo = m; else hi = m; }
    return jdToDate(hi);
  };
  const end = startJd + 1;
  const out: DayHighlights = { retroStarts: [], ingresses: [], exact: null };

  for (const p of PLANETS) {
    if (p.id > 1 && p.id <= 9 && spd(startJd, p.id) >= 0 && spd(end, p.id) < 0)
      out.retroStarts.push({ name: p.name, glyph: p.glyph, at: bisect((jd) => spd(jd, p.id) < 0, startJd, end) });
    if (p.id <= 1) {
      const s0 = Math.floor(lon(startJd, p.id) / 30), s1 = Math.floor(lon(end, p.id) / 30);
      if (s0 !== s1) out.ingresses.push({ name: p.name, glyph: p.glyph, sign: SIGNS[s1], at: bisect((jd) => Math.floor(lon(jd, p.id) / 30) === s0, startJd, end) });
    }
  }

  // Candidate pairs: fast planet vs natal points or other planets.
  type Target = { name: string; glyph: string; lonAt: (jd: number) => number; slow: number };
  const targets: Target[] = natal
    ? [...natal.points.map((n) => ({ name: n.name, glyph: n.glyph, lonAt: () => n.lon, slow: 1 })),
       ...(natal.asc != null ? [{ name: "Ascendente", glyph: "AC", lonAt: () => natal.asc!, slow: 1 }] : []),
       ...(natal.mc != null ? [{ name: "Meio do Céu", glyph: "MC", lonAt: () => natal.mc!, slow: 1 }] : [])]
    : PLANETS.map((p) => ({ name: p.name, glyph: p.glyph, lonAt: (jd: number) => lon(jd, p.id), slow: p.id / 9 }));
  let best: { score: number; v: NonNullable<DayHighlights["exact"]> } | null = null;
  for (const p of PLANETS.filter((x) => FAST.includes(x.name))) {
    for (const t of targets) {
      if (t.name === p.name && !natal) continue;
      if (!natal && FAST.indexOf(t.name) > -1 && FAST.indexOf(t.name) < FAST.indexOf(p.name)) continue; // avoid duplicates
      for (const a of ASPECTS) {
        const g = (jd: number) => Math.abs(norm(lon(jd, p.id) - t.lonAt(jd) + 180) - 180) - a.angle;
        const hours = Array.from({ length: 25 }, (_, i) => startJd + i / 24);
        const vals = hours.map(g);
        for (let i = 0; i < 24; i++) {
          const crosses = Math.sign(vals[i]) !== Math.sign(vals[i + 1]);
          const touch = a.angle === 0 && i > 0 && vals[i] < 0.6 && vals[i] <= vals[i - 1] && vals[i] <= vals[i + 1];
          if (!crosses && !touch) continue;
          let at: Date;
          if (crosses) at = bisect((jd) => g(jd) > 0, hours[i], hours[i + 1]);
          else { let lo = hours[i - 1], hi = hours[i + 1]; while (hi - lo > 1 / 1440) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (g(m1) < g(m2)) hi = m2; else lo = m1; } at = jdToDate(lo); }
          const score = ASPECT_WEIGHT[a.name] * 10 + t.slow * 10 + (p.name === "Lua" ? 0 : 15);
          if (!best || score > best.score)
            best = { score, v: { a: p.glyph, ag: a.glyph, b: t.glyph, label: `${p.name} ${a.name} ${natal ? "seu " : ""}${t.name}`, at } };
          break;
        }
      }
    }
  }
  out.exact = best?.v ?? null;
  return out;
}

export function formatTime(d: Date) {
  return new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(d);
}
