import { useCallback, useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "@/lib/firebase";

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
  birth_date: string;
  birth_time: string;
  latitude: number;
  longitude: number;
  timezone: string;
} => !!p && !!p.birth_date && !!p.birth_time && p.latitude != null && p.longitude != null && !!p.timezone;

const DEFAULT_GUEST_PROFILE: Profile = {
  id: "guest-user",
  full_name: "Izadora",
  birth_date: "1995-05-02",
  birth_time: "07:58:00",
  birth_place: "Uberlândia, MG, Brasil",
  latitude: -18.91861,
  longitude: -48.27722,
  timezone: "America/Sao_Paulo",
};

export function useProfile(userId: string | undefined) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  const loading = userId != null && loadedFor !== userId;

  useEffect(() => {
    if (!userId) {
      setProfile(null);
      return;
    }
    let alive = true;

    const localProfileStr = localStorage.getItem("astraplan_profile");
    let localProfile: Profile | null = null;
    if (localProfileStr) {
      try {
        localProfile = JSON.parse(localProfileStr) as Profile;
      } catch {
        localProfile = null;
      }
    }

    if (userId === "guest-user") {
      const isLegacyDefault =
        localProfile?.id === "guest-user" &&
        localProfile.birth_date === "1998-05-15" &&
        localProfile.birth_time?.startsWith("14:30") &&
        localProfile.birth_place === "São Paulo, SP, Brasil";
      setProfile(
        localProfile?.id === "guest-user" && !isLegacyDefault
          ? localProfile
          : DEFAULT_GUEST_PROFILE,
      );
      setLoadedFor(userId);
      return;
    }

    const path = `users/${userId}`;
    getDoc(doc(db, "users", userId))
      .then((snap) => {
        if (!alive) return;
        if (snap.exists()) {
          const data = snap.data() as Profile;
          setProfile(data);
        } else {
          setProfile(localProfile?.id === userId ? localProfile : null);
        }
        setLoadedFor(userId);
      })
      .catch((err) => {
        if (!alive) return;
        try {
          handleFirestoreError(err, OperationType.GET, path);
        } catch {
          setProfile(localProfile?.id === userId ? localProfile : null);
          setLoadedFor(userId);
        }
      });

    return () => {
      alive = false;
    };
  }, [userId, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { profile, loading, reload };
}

export interface CityResult {
  id: number;
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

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
