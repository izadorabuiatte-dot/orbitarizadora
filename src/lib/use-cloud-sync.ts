import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { hydrateFromRemote, readLocalEvents, setRemoteSink, type Event } from "@/lib/study-planner-store";

/** Loads the signed-in user's planner from their account and keeps it in sync. */
export function useCloudSync(userId: string | undefined) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const push = (events: Event[]) =>
      supabase.from("planner_data").upsert({ user_id: userId, events: events as never, updated_at: new Date().toISOString() });

    (async () => {
      const { data } = await supabase.from("planner_data").select("events").eq("user_id", userId).maybeSingle();
      if (!alive) return;
      if (data) hydrateFromRemote(data.events);
      else await push(readLocalEvents()); // first sign-in: keep what was planned on this device
      setRemoteSink((events) => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => { push(events); }, 600);
      });
      setReady(true);
    })();

    return () => {
      alive = false;
      setRemoteSink(null);
      if (timer) clearTimeout(timer);
    };
  }, [userId]);

  return ready;
}
