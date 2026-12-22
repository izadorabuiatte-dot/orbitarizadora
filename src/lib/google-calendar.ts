import { addDays, format, parseISO } from "date-fns";
import type { CreateEventInput } from "@/lib/study-planner-store";
import type { IsoDate } from "@/lib/week-utils";

const CALENDAR_API_BASE = "https://www.googleapis.com/calendar/v3/calendars/primary/events";

export interface GoogleCalendarEvent {
  id: string;
  summary?: string;
  description?: string;
  htmlLink?: string;
  status?: string;
  start?: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  end?: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
}

export class GoogleCalendarAuthError extends Error {
  constructor(message = "Sessão do Google Agenda expirada ou não autorizada.") {
    super(message);
    this.name = "GoogleCalendarAuthError";
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401 || res.status === 403) {
    throw new GoogleCalendarAuthError();
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `Erro Google Agenda (${res.status})`);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export async function fetchGoogleCalendarEvents(
  accessToken: string,
  startDateIso: string,
  endDateIso: string,
): Promise<GoogleCalendarEvent[]> {
  const timeMin = new Date(`${startDateIso}T00:00:00`).toISOString();
  const timeMax = new Date(`${endDateIso}T23:59:59`).toISOString();
  const params = new URLSearchParams({
    timeMin,
    timeMax,
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "100",
  });
  const res = await fetch(`${CALENDAR_API_BASE}?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const data = await handleResponse<{ items?: GoogleCalendarEvent[] }>(res);
  return (data.items ?? []).filter((item) => item.status !== "cancelled");
}

export async function createGoogleCalendarEvent(
  accessToken: string,
  input: {
    title: string;
    date: IsoDate;
    time?: string;
    durationMinutes: number;
    description?: string;
    attention?: string;
  },
): Promise<GoogleCalendarEvent> {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Sao_Paulo";
  const descParts = [input.description, input.attention ? `Insight astrológico: ${input.attention}` : undefined].filter(
    Boolean,
  );

  let body: Record<string, unknown>;
  if (input.time && /^\d{2}:\d{2}/.test(input.time)) {
    const startDt = new Date(`${input.date}T${input.time.slice(0, 5)}:00`);
    const mins = Math.max(input.durationMinutes || 60, 15);
    const endDt = new Date(startDt.getTime() + mins * 60_000);
    body = {
      summary: input.title,
      description: descParts.join("\n\n") || undefined,
      start: { dateTime: startDt.toISOString(), timeZone: tz },
      end: { dateTime: endDt.toISOString(), timeZone: tz },
    };
  } else {
    const nextDay = format(addDays(parseISO(input.date), 1), "yyyy-MM-dd");
    body = {
      summary: input.title,
      description: descParts.join("\n\n") || undefined,
      start: { date: input.date },
      end: { date: nextDay },
    };
  }

  const res = await fetch(CALENDAR_API_BASE, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  return handleResponse<GoogleCalendarEvent>(res);
}

export async function deleteGoogleCalendarEvent(accessToken: string, eventId: string): Promise<void> {
  const res = await fetch(`${CALENDAR_API_BASE}/${encodeURIComponent(eventId)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  await handleResponse<void>(res);
}

export function gcalEventDate(ev: GoogleCalendarEvent): IsoDate | null {
  const raw = ev.start?.dateTime ?? ev.start?.date;
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw as IsoDate;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  return format(d, "yyyy-MM-dd") as IsoDate;
}

export function gcalEventToPlannerInput(ev: GoogleCalendarEvent): CreateEventInput | null {
  const date = gcalEventDate(ev);
  if (!date) return null;

  let time: string | undefined;
  let durationMinutes = 60;

  if (ev.start?.dateTime) {
    const start = new Date(ev.start.dateTime);
    if (!Number.isNaN(start.getTime())) {
      time = format(start, "HH:mm");
      if (ev.end?.dateTime) {
        const end = new Date(ev.end.dateTime);
        const diff = Math.round((end.getTime() - start.getTime()) / 60_000);
        if (diff > 0 && diff <= 24 * 60) durationMinutes = diff;
      }
    }
  } else {
    durationMinutes = 0;
  }

  return {
    date,
    title: (ev.summary || "Evento do Google Agenda").slice(0, 200),
    description: ev.description?.slice(0, 2000),
    time,
    durationMinutes,
    isTest: false,
    googleEventId: ev.id,
    googleSyncStatus: "synced",
  };
}
