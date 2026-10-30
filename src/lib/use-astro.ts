import { useEffect, useState } from "react";
import {
  computeNatal, computeTransits, dayHighlights, enrichTimings, zonedToUtc, moonPhase, transitAspects,
  type Aspect, type DayHighlights, type NatalChart, type Position,
} from "@/lib/astro";
import type { IsoDate } from "@/lib/week-utils";

export interface DayAstro { transits: Position[]; phase: ReturnType<typeof moonPhase>; aspects: Aspect[]; highlights?: DayHighlights }

interface Birth { birth_date: string; birth_time: string; latitude: number; longitude: number; timezone: string }

export function useAstroWeek(birth: Birth | null, weekDays: IsoDate[]) {
  const [natal, setNatal] = useState<NatalChart | null>(null);
  const [days, setDays] = useState<Record<IsoDate, DayAstro>>({});
  const [error, setError] = useState(false);
  const key = birth ? `${birth.birth_date}|${birth.birth_time}|${birth.latitude}|${birth.longitude}|${birth.timezone}` : "";
  const weekKey = weekDays.join(",");

  useEffect(() => {
    if (!birth) return;
    let alive = true;
    computeNatal({ date: birth.birth_date, time: birth.birth_time.slice(0, 5), timeZone: birth.timezone, lat: birth.latitude, lon: birth.longitude })
      .then((n) => alive && setNatal(n))
      .catch(() => alive && setError(true));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!natal || !birth) return;
    let alive = true;
    (async () => {
      const out: Record<IsoDate, DayAstro> = {};
      for (const d of weekDays) {
        const transits = await computeTransits(d, birth.timezone);
        const aspects = transitAspects(transits, natal);
        await enrichTimings(transits, aspects, zonedToUtc(d, "12:00", birth.timezone), true);
        out[d] = { transits, phase: moonPhase(transits), aspects, highlights: await dayHighlights(d, birth.timezone, natal) };
      }
      if (alive) setDays(out);
    })().catch(() => alive && setError(true));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [natal, weekKey]);

  return { natal, days, error };
}
