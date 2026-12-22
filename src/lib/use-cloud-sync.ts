import { useEffect, useState } from "react";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "@/lib/firebase";
import { hydrateFromRemote, readLocalEvents, setRemoteSink, type Event } from "@/lib/study-planner-store";

const MAX_CLOUD_EVENTS = 500;

function stripUndefined(ev: Event): Record<string, unknown> {
  const out: Record<string, unknown> = {
    id: ev.id,
    date: ev.date,
    title: ev.title,
    durationMinutes: ev.durationMinutes,
    isTest: ev.isTest,
    order: ev.order,
  };
  if (ev.description !== undefined) out.description = ev.description;
  if (ev.attention !== undefined) out.attention = ev.attention;
  if (ev.time !== undefined) out.time = ev.time;
  if (ev.customIcon !== undefined) out.customIcon = ev.customIcon;
  if (ev.customColor !== undefined) out.customColor = ev.customColor;
  if (ev.googleEventId !== undefined) out.googleEventId = ev.googleEventId;
  if (ev.googleSyncStatus !== undefined) out.googleSyncStatus = ev.googleSyncStatus;
  if (ev.googleSyncError !== undefined) out.googleSyncError = ev.googleSyncError;
  if (ev.reminderMinutes !== undefined) out.reminderMinutes = ev.reminderMinutes;
  return out;
}

/** Loads the signed-in user's planner from Firestore and keeps it in sync. */
export function useCloudSync(userId: string | undefined) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!userId) return;

    if (userId === "guest-user") {
      setReady(true);
      return;
    }

    let alive = true;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const path = `planner/${userId}`;

    // Exclusão de conta: congela a sincronização ANTES de apagar o doc,
    // senão o snapshot "não existe" recria o planner via push(local).
    const onDeleting = () => {
      deleting = true;
      if (timer) clearTimeout(timer);
      setRemoteSink(null);
    };
    window.addEventListener("astraplan:account-deleting", onDeleting);
    const docRef = doc(db, "planner", userId);

    const push = async (events: Event[]) => {
      const sanitized = events.slice(0, MAX_CLOUD_EVENTS).map(stripUndefined);
      try {
        await setDoc(docRef, {
          userId,
          events: sanitized,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.WRITE, path);
        } catch (wrapped) {
          console.error(wrapped);
        }
      }
    };

    const unsubscribe = onSnapshot(
      docRef,
      (snap) => {
        if (!alive) return;
        if (deleting) {
          setReady(true);
          return;
        }
        if (snap.exists()) {
          const data = snap.data() as { events?: Event[] };
          if (Array.isArray(data.events)) {
            hydrateFromRemote(data.events);
          }
        } else {
          void push(readLocalEvents());
        }
        setReady(true);
      },
      (error) => {
        if (!alive) return;
        try {
          handleFirestoreError(error, OperationType.GET, path);
        } catch (wrapped) {
          console.error(wrapped);
        }
        setReady(true);
      },
    );

    setRemoteSink((events) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        void push(events);
      }, 600);
    });

    return () => {
      alive = false;
      window.removeEventListener("astraplan:account-deleting", onDeleting);
      unsubscribe();
      setRemoteSink(null);
      if (timer) clearTimeout(timer);
    };
  }, [userId]);

  return ready;
}
