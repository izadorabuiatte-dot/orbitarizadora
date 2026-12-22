/**
 * Study Planner data layer — the single source of truth (cloudboard hard rule
 * 10). Study Planner is the calculator shape: no Supabase, no auth, no server.
 * All state lives in `localStorage` under one versioned key. There is no
 * `SeedDataProvider` / `SupabaseDataProvider` split and no `src/data/seed.ts`
 * for this template — the tool IS the product from the first pixel.
 *
 * Reactivity: every write dispatches a `study-planner-change` window event; all
 * read hooks subscribe to it and re-derive synchronously, so no consumer can go
 * stale (hard rule 4). Reads never return unfiltered data — the "filter" for
 * every read hook is the 7-day `weekDays` range (hard rule 3).
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { formatDayLong, formatDayTotal, type IsoDate } from "@/lib/week-utils";

const RAW_KEY = "study-planner-v1";
const CHANGE_EVENT = "study-planner-change";

/** One study block (or a flagged test) placed on a specific day. */
export interface Event {
  /** Stable id — `crypto.randomUUID()`. */
  id: string;
  /** ISO date "yyyy-MM-dd" — the day column this card lives in. */
  date: IsoDate;
  /** Free-text title, e.g. "Bio ch. 4 — photosynthesis". */
  title: string;
  /** Optional notes / focus areas. */
  description?: string;
  /** Optional astrological heads-up shown in amber on the card. */
  attention?: string;
  /** Optional start time "HH:mm". */
  time?: string;
  /** Planned minutes. Test cards use `0` by convention (excluded from totals). */
  durationMinutes: number;
  /** `true` = the test itself (amber flag, excluded from day totals). */
  isTest: boolean;
  /** Stable sort key within a day, 0-based; maintained by drag reorder. */
  order: number;
  /** Optional custom icon id selected by the user. */
  customIcon?: string;
  /** Optional custom color id selected by the user. */
  customColor?: string;
  /** Optional Google Calendar event ID when synced. */
  googleEventId?: string;
  /** Sync state with Google Calendar. */
  googleSyncStatus?: "synced" | "pending" | "error";
  /** Optional error message if Google Calendar sync failed. */
  googleSyncError?: string;
  /** Optional reminder lead time in minutes before the event (0, 15, 30, 60). */
  reminderMinutes?: number;
}

/** Shape written to localStorage. */
export interface StudyPlannerStore {
  events: Event[];
}

/** Input for `useCreateEvent().mutate` — id + order are assigned by the store. */
export type CreateEventInput = Omit<Event, "id" | "order">;

// ── Validation ─────────────────────────────────────────────────────────────

const MAX_TITLE = 200;
const MAX_DESCRIPTION = 2000;
const MAX_MINUTES = 24 * 60;
const MAX_EVENTS = 5000;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function cleanText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function cleanMinutes(value: unknown): number {
  const n = typeof value === "number" && Number.isFinite(value) ? Math.round(value) : 0;
  return Math.min(Math.max(n, 0), MAX_MINUTES);
}

/** Coerces untrusted data (storage or form input) into a safe Event, or null. */
function sanitizeEvent(raw: unknown): Event | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = typeof r.id === "string" ? r.id.slice(0, 64) : "";
  const date = typeof r.date === "string" && ISO_DATE_RE.test(r.date) ? r.date : "";
  const title = cleanText(r.title, MAX_TITLE);
  if (!id || !date || !title) return null;
  const description = cleanText(r.description, MAX_DESCRIPTION);
  const attention = cleanText(r.attention, 400);
  const time = typeof r.time === "string" ? cleanText(r.time, 10) : "";
  return {
    id,
    date: date as IsoDate,
    title,
    ...(description ? { description } : {}),
    ...(attention ? { attention } : {}),
    ...(time ? { time } : {}),
    durationMinutes: cleanMinutes(r.durationMinutes),
    isTest: r.isTest === true,
    order: typeof r.order === "number" && Number.isFinite(r.order) ? r.order : 0,
    ...(typeof r.customIcon === "string" && r.customIcon ? { customIcon: cleanText(r.customIcon, 60) } : {}),
    ...(typeof r.customColor === "string" && r.customColor ? { customColor: cleanText(r.customColor, 40) } : {}),
    ...(typeof r.googleEventId === "string" && r.googleEventId ? { googleEventId: cleanText(r.googleEventId, 256) } : {}),
    ...(r.googleSyncStatus === "synced" || r.googleSyncStatus === "pending" || r.googleSyncStatus === "error"
      ? { googleSyncStatus: r.googleSyncStatus }
      : {}),
    ...(typeof r.googleSyncError === "string" && r.googleSyncError ? { googleSyncError: cleanText(r.googleSyncError, 240) } : {}),
    ...(typeof r.reminderMinutes === "number" &&
    Number.isFinite(r.reminderMinutes) &&
    r.reminderMinutes >= 0 &&
    r.reminderMinutes <= 1440
      ? { reminderMinutes: Math.round(r.reminderMinutes) }
      : {}),
  };
}

// ── Raw localStorage access ────────────────────────────────────────────────

function readStore(): StudyPlannerStore {
  try {
    const raw = localStorage.getItem(RAW_KEY);
    if (raw === null) return { events: [] };
    const parsed = JSON.parse(raw) as { events?: unknown };
    if (!Array.isArray(parsed?.events)) return { events: [] };
    const events = parsed.events
      .slice(0, MAX_EVENTS)
      .map(sanitizeEvent)
      .filter((e): e is Event => e !== null);
    return { events };
  } catch {
    return { events: [] };
  }
}

function writeStore(data: StudyPlannerStore, fromRemote = false): void {
  try {
    localStorage.setItem(RAW_KEY, JSON.stringify(data));
  } catch {
    // localStorage quota errors are intentionally ignored in v1.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  if (!fromRemote) remoteSink?.(data.events);
}

// ── Account sync ───────────────────────────────────────────────────────────
// localStorage stays the synchronous cache; when signed in, every write is
// also pushed (debounced) to the user's account so all devices match.
let remoteSink: ((events: Event[]) => void) | null = null;

export function setRemoteSink(sink: ((events: Event[]) => void) | null) {
  remoteSink = sink;
}

/** Replace the local cache with events loaded from the account. */
export function hydrateFromRemote(raw: unknown): void {
  const events = Array.isArray(raw)
    ? raw.slice(0, MAX_EVENTS).map(sanitizeEvent).filter((e): e is Event => e !== null)
    : [];
  writeStore({ events }, true);
}

export function readLocalEvents(): Event[] {
  return readStore().events;
}

/** Subscribe to store writes; returns a cleanup fn. */
function onStoreChange(handler: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, handler);
  return () => window.removeEventListener(CHANGE_EVENT, handler);
}

// ── Reads ───────────────────────────────────────────────────────────────────

/**
 * All events plus a readiness flag. `isReady` is false until the first
 * localStorage read on mount (avoids an SSR/first-paint flash). Reads on mount
 * and re-reads on every `study-planner-change`.
 */
export function useStudyPlannerStore(): { events: Event[]; isReady: boolean } {
  const [store, setStore] = useState<StudyPlannerStore | null>(null);

  useEffect(() => {
    setStore(readStore());
    return onStoreChange(() => setStore(readStore()));
  }, []);

  return { events: store?.events ?? [], isReady: store !== null };
}

/**
 * Events for the currently viewed week, grouped by day and sorted by `order`.
 * `weekDays` is the 7-element ISO array from `getWeekDays(offset)` — the
 * implicit week filter.
 */
export function useWeekEvents(weekDays: IsoDate[]): {
  eventsByDay: Record<IsoDate, Event[]>;
} {
  const { events } = useStudyPlannerStore();

  const eventsByDay = useMemo(() => {
    const daySet = new Set(weekDays);
    const map: Record<IsoDate, Event[]> = {};
    for (const day of weekDays) map[day] = [];

    for (const event of events) {
      if (daySet.has(event.date)) map[event.date].push(event);
    }

    for (const day of weekDays) {
      map[day].sort((a, b) => a.order - b.order);
    }

    return map;
  }, [events, weekDays]);

  return { eventsByDay };
}

/**
 * Minutes per day, test events excluded (plan D4 rabbit hole). Derived from
 * `useWeekEvents` so it always agrees with the grid.
 */
export function useDayTotals(weekDays: IsoDate[]): {
  totalsByDay: Record<IsoDate, number>;
} {
  const { eventsByDay } = useWeekEvents(weekDays);

  const totalsByDay = useMemo(() => {
    const result: Record<IsoDate, number> = {};
    for (const day of weekDays) {
      result[day] = (eventsByDay[day] ?? [])
        .filter((e) => !e.isTest)
        .reduce((sum, e) => sum + e.durationMinutes, 0);
    }
    return result;
  }, [eventsByDay, weekDays]);

  return { totalsByDay };
}

// ── Mutations (synchronous localStorage writes) ─────────────────────────────

/** Adds a new event to its day, appended after the day's current last card. */
export function useCreateEvent(): { mutate: (input: CreateEventInput) => void } {
  const mutate = useCallback((input: CreateEventInput) => {
    const store = readStore();
    const dayEvents = store.events.filter((e) => e.date === input.date);
    const maxOrder =
      dayEvents.length > 0 ? Math.max(...dayEvents.map((e) => e.order)) : -1;

    const newEvent: Event = {
      id: crypto.randomUUID(),
      order: maxOrder + 1,
      ...input,
    };

    writeStore({ events: [...store.events, newEvent] });
  }, []);

  return { mutate };
}

/** Patches an existing event by id (Edit sheet Save). */
export function useUpdateEvent(): {
  mutate: (id: string, patch: Partial<Omit<Event, "id">>) => void;
} {
  const mutate = useCallback(
    (id: string, patch: Partial<Omit<Event, "id">>) => {
      const store = readStore();
      const events = store.events.map((e) =>
        e.id === id ? { ...e, ...patch } : e,
      );
      writeStore({ events });
    },
    [],
  );

  return { mutate };
}

/** Removes an event by id (menu Delete / Edit sheet Delete). */
export function useDeleteEvent(): { mutate: (id: string) => void } {
  const mutate = useCallback((id: string) => {
    const store = readStore();
    writeStore({ events: store.events.filter((e) => e.id !== id) });
  }, []);

  return { mutate };
}

/**
 * Moves a card within a day (reorder) or to another day (move), recomputing
 * `order` in both the source and target days. Called from dnd-kit's
 * `onDragEnd`; the drag overlay supplies the in-flight visual, this commits the
 * final position. Synchronous — no rollback needed (hard rule 11).
 */
export function useReorderEvents(): {
  mutate: (
    activeId: string,
    targetDate: IsoDate,
    newOrderInTargetDay: number,
  ) => void;
} {
  const mutate = useCallback(
    (activeId: string, targetDate: IsoDate, newOrderInTargetDay: number) => {
      const store = readStore();
      const event = store.events.find((e) => e.id === activeId);
      if (!event) return;

      const sourceDate = event.date;
      const remaining = store.events.filter((e) => e.id !== activeId);

      // Recompute order in the source day (after removal).
      const sourceDayEvents = remaining
        .filter((e) => e.date === sourceDate)
        .sort((a, b) => a.order - b.order)
        .map((e, i) => ({ ...e, order: i }));

      // Insert into the target day at the requested index, then renumber.
      const targetDayEvents = remaining
        .filter((e) => e.date === targetDate)
        .sort((a, b) => a.order - b.order);

      const updatedEvent: Event = { ...event, date: targetDate };
      const insertAt = Math.max(
        0,
        Math.min(newOrderInTargetDay, targetDayEvents.length),
      );
      targetDayEvents.splice(insertAt, 0, updatedEvent);
      const reorderedTargetDay = targetDayEvents.map((e, i) => ({
        ...e,
        order: i,
      }));

      const otherEvents = remaining.filter(
        (e) => e.date !== sourceDate && e.date !== targetDate,
      );

      const finalEvents = [
        ...otherEvents,
        ...(sourceDate !== targetDate ? sourceDayEvents : []),
        ...reorderedTargetDay,
      ];

      writeStore({ events: finalEvents });
    },
    [],
  );

  return { mutate };
}

/**
 * Removes the localStorage key entirely (Clear all → confirm). After this,
 * `useHasStarted()` returns false and the welcome card returns — reset and
 * first-run are the same state (plan D6).
 */
export function useClearAll(): { clearAll: () => void } {
  const clearAll = useCallback(() => {
    try {
      localStorage.removeItem(RAW_KEY);
    } catch {
      // ignore
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
    remoteSink?.([]);
  }, []);

  return { clearAll };
}

/**
 * Copies the current week to the clipboard as clean plain text (day headers,
 * bullet lines per event, study totals). No data change — the caller shows the
 * "Week copied to clipboard" toast.
 */
export function useCopyWeekAsText(weekDays: IsoDate[]): {
  copy: (weekTitle: string) => Promise<void>;
} {
  const { eventsByDay } = useWeekEvents(weekDays);
  const { totalsByDay } = useDayTotals(weekDays);

  const copy = useCallback(
    async (weekTitle: string) => {
      const lines: string[] = [`Planner Órbita — ${weekTitle}`, ""];

      for (const day of weekDays) {
        lines.push(formatDayLong(day));

        const dayEvents = eventsByDay[day] ?? [];
        if (dayEvents.length === 0) {
          lines.push("  (sem compromissos)");
        } else {
          for (const e of dayEvents) {
            const testMark = e.isTest ? " [PROVA]" : "";
            const dur = e.isTest
              ? ""
              : ` — ${formatDayTotal(e.durationMinutes)}`;
            lines.push(`  • ${e.title}${testMark}${dur}`);
            if (e.description) lines.push(`    ${e.description}`);
          }
        }

        const total = totalsByDay[day] ?? 0;
        if (total > 0) lines.push(`  Total do dia: ${formatDayTotal(total)}`);
        lines.push("");
      }

      await navigator.clipboard.writeText(lines.join("\n"));
    },
    [eventsByDay, totalsByDay, weekDays],
  );

  return { copy };
}
