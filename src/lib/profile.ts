import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface Profile {
  id: string;
  full_name: string | null;
  birth_date: string | null;
  birth_time: string | null;
  birth_place: string | null;
  latitude: number | null;
  longitude: number | null;
  timezone: string | null;
}

export const isProfileComplete = (p: Profile | null): p is Profile & {
  birth_date: string; birth_time: string; latitude: number; longitude: number; timezone: string;
} => !!p && !!p.birth_date && !!p.birth_time && p.latitude != null && p.longitude != null && !!p.timezone;

export function useProfile(userId: string | undefined) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  // "Are we still waiting for this exact user's row?" — derived rather than a
  // flag, so a cold load can't briefly report "loaded, no birth data" in the
  // render between the account resolving and its lookup starting. That flash
  // bounced signed-in people straight off /plan and back to the form.
  const loading = userId != null && loadedFor !== userId;

  useEffect(() => {
    if (!userId) { setProfile(null); return; }
    let alive = true;
    supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!alive) return;
        setProfile((data as Profile | null) ?? null);
        setLoadedFor(userId);
      });
    return () => { alive = false; };
  }, [userId, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { profile, loading, reload };
}

export interface CityResult { id: number; name: string; admin1?: string; country?: string; latitude: number; longitude: number; timezone: string }

/** City search (Open-Meteo geocoding — returns coordinates + IANA timezone). */
export async function searchCities(query: string): Promise<CityResult[]> {
  const q = query.trim().slice(0, 80);
  if (q.length < 2) return [];
  const res = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=pt&format=json`,
  );
  if (!res.ok) return [];
  const json = await res.json();
  return (json.results ?? []) as CityResult[];
}

export const cityLabel = (c: CityResult) => [c.name, c.admin1, c.country].filter(Boolean).join(", ");
