import { useCallback, useEffect, useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import { formatWhen, signOf } from "@/lib/astro";
import type { Event } from "@/lib/study-planner-store";
import type { DayAstro } from "@/lib/use-astro";
import { isToday, type IsoDate } from "@/lib/week-utils";

const PREFS_KEY = "astraplan:notif-prefs-v1";
const STATE_KEY = "astraplan:notif-state-v1";

export interface NotificationPrefs {
  browserEnabled: boolean;
  eventReminders: boolean;
  transitAlerts: boolean;
  examAlerts: boolean;
  defaultReminderMinutes: 0 | 15 | 30 | 60;
}

export interface AppNotification {
  id: string;
  kind: "reminder" | "exam" | "transit";
  title: string;
  body: string;
  whenLabel: string;
  planetKey?: string;
  eventId?: string;
  read: boolean;
  priority: number;
}

interface PersistedNotifState {
  readIds: string[];
  dispatchedIds: string[];
}

const DEFAULT_PREFS: NotificationPrefs = {
  browserEnabled: true,
  eventReminders: true,
  transitAlerts: true,
  examAlerts: true,
  defaultReminderMinutes: 15,
};

function readPrefs(): NotificationPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<NotificationPrefs>) };
  } catch {
    return DEFAULT_PREFS;
  }
}

function readState(): PersistedNotifState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return { readIds: [], dispatchedIds: [] };
    const parsed = JSON.parse(raw) as Partial<PersistedNotifState>;
    return {
      readIds: Array.isArray(parsed.readIds) ? parsed.readIds.slice(-200) : [],
      dispatchedIds: Array.isArray(parsed.dispatchedIds) ? parsed.dispatchedIds.slice(-200) : [],
    };
  } catch {
    return { readIds: [], dispatchedIds: [] };
  }
}

function saveState(next: PersistedNotifState) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

function getBrowserPermission(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return window.Notification.permission;
}

function triggerBrowserNotification(title: string, body: string) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (window.Notification.permission !== "granted") return;
  try {
    new window.Notification(title, {
      body,
      icon: "/favicon.ico",
    });
  } catch {
    // ignore restricted browser notification environments
  }
}

function eventTargetTimestamp(ev: Event): number {
  const timeStr = ev.time && /^\d{2}:\d{2}/.test(ev.time) ? ev.time.slice(0, 5) : "08:00";
  return new Date(`${ev.date}T${timeStr}:00`).getTime();
}

export function useNotifications(
  events: Event[],
  astroByDay: Record<IsoDate, DayAstro>,
) {
  const [prefs, setPrefs] = useState<NotificationPrefs>(() => readPrefs());
  const [state, setState] = useState<PersistedNotifState>(() => readState());
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(
    () => getBrowserPermission(),
  );
  const [nowTick, setNowTick] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowTick(Date.now());
      setPermission(getBrowserPermission());
    }, 30_000);
    return () => window.clearInterval(interval);
  }, []);

  const updatePrefs = useCallback((patch: Partial<NotificationPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const requestPermission = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast.error("Este navegador não suporta notificações do sistema.");
      return "unsupported" as const;
    }
    try {
      const result = await window.Notification.requestPermission();
      setPermission(result);
      if (result === "granted") {
        updatePrefs({ browserEnabled: true });
        toast.success("Notificações do navegador ativadas!");
        triggerBrowserNotification(
          "Órbita · Notificações ativadas",
          "Você receberá lembretes de compromissos e trânsitos astrológicos.",
        );
      } else if (result === "denied") {
        toast.error("Permissão bloqueada no navegador. Você ainda verá alertas dentro do app.");
      }
      return result;
    } catch {
      return getBrowserPermission();
    }
  }, [updatePrefs]);

  const notifications = useMemo<AppNotification[]>(() => {
    const readSet = new Set(state.readIds);
    const list: AppNotification[] = [];
    const todayIso = format(new Date(nowTick), "yyyy-MM-dd") as IsoDate;

    // 1. Astrological transit notifications for today
    if (prefs.transitAlerts) {
      const todayAstro = astroByDay[todayIso];
      if (todayAstro) {
        const moonPos = todayAstro.transits.find((t) => t.name === "Lua");
        const moonSign = moonPos ? signOf(moonPos.lon).sign : "";
        const moonId = `transit-moon-${todayIso}-${moonSign}`;
        list.push({
          id: moonId,
          kind: "transit",
          title: `Lua ${todayAstro.phase.name}${moonSign ? ` em ${moonSign}` : ""}`,
          body: `Iluminação de ${todayAstro.phase.illumination}% hoje — ajuste o ritmo dos seus estudos ao clima lunar.`,
          whenLabel: "Hoje",
          planetKey: "Lua",
          read: readSet.has(moonId),
          priority: 2,
        });

        const topAspect = todayAstro.aspects[0];
        if (topAspect) {
          const aspectId = `transit-aspect-${todayIso}-${topAspect.transit.name}-${topAspect.natal.name}`;
          list.push({
            id: aspectId,
            kind: "transit",
            title: `${topAspect.transit.name} ${topAspect.aspect.name} ${topAspect.natal.name} natal`,
            body: `Aspecto mais ativo do dia (orbe ${topAspect.orb.toFixed(1)}°)${
              topAspect.timing ? ` · exato ${formatWhen(topAspect.timing.exact)}` : ""
            }.`,
            whenLabel: "Trânsito pessoal",
            planetKey: topAspect.transit.name,
            read: readSet.has(aspectId),
            priority: 3,
          });
        }

        const retros = todayAstro.transits.filter((t) => t.retro);
        if (retros.length > 0) {
          const retroNames = retros.map((r) => r.name).join(", ");
          const retroId = `transit-retro-${todayIso}-${retroNames}`;
          list.push({
            id: retroId,
            kind: "transit",
            title: `℞ ${retroNames} retrógrado${retros.length > 1 ? "s" : ""}`,
            body: "Bom dia para revisar conteúdos antigos, conferir horários e validar detalhes antes de entregar.",
            whenLabel: "Alerta celeste",
            planetKey: retros[0].name,
            read: readSet.has(retroId),
            priority: 4,
          });
        }
      }
    }

    // 2. Upcoming commitment and exam reminders
    for (const ev of events) {
      const targetMs = eventTargetTimestamp(ev);
      const diffMins = Math.round((targetMs - nowTick) / 60_000);
      const isSameOrFutureWindow = diffMins >= -30 && diffMins <= 48 * 60;
      if (!isSameOrFutureWindow) continue;

      if (ev.isTest && prefs.examAlerts) {
        const id = `exam-${ev.id}-${ev.date}`;
        const dayText = isToday(ev.date)
          ? "Hoje"
          : format(parseISO(ev.date), "EEE, d 'de' MMM", { locale: ptBR });
        list.push({
          id,
          kind: "exam",
          title: `Prova: ${ev.title}`,
          body: ev.attention || `Avaliação marcada para ${dayText}${ev.time ? ` às ${ev.time}` : ""}.`,
          whenLabel: ev.time ? `${dayText} · ${ev.time}` : dayText,
          eventId: ev.id,
          read: readSet.has(id),
          priority: isToday(ev.date) ? 0 : 1,
        });
      }

      if (prefs.eventReminders && (ev.reminderMinutes !== undefined || ev.time)) {
        const leadMins = ev.reminderMinutes ?? prefs.defaultReminderMinutes;
        const id = `reminder-${ev.id}-${ev.date}-${ev.time ?? "day"}-${leadMins}`;
        const whenStr =
          diffMins <= 0
            ? "Agora"
            : diffMins < 60
              ? `Em ${diffMins} min`
              : diffMins < 24 * 60
                ? `Em ${Math.round(diffMins / 60)}h`
                : format(parseISO(ev.date), "EEE, d MMM", { locale: ptBR });

        list.push({
          id,
          kind: "reminder",
          title: ev.title,
          body: ev.attention
            ? ev.attention
            : `Lembrete configurado para ${leadMins === 0 ? "na hora" : `${leadMins} min antes`}.`,
          whenLabel: ev.time ? `${whenStr} · ${ev.time}` : whenStr,
          eventId: ev.id,
          read: readSet.has(id),
          priority: diffMins <= leadMins ? 0 : 2,
        });
      }
    }

    return list.sort((a, b) => a.priority - b.priority);
  }, [events, astroByDay, state.readIds, prefs, nowTick]);

  // Automatic real-time dispatcher when a scheduled reminder time is reached
  useEffect(() => {
    const dispatchedSet = new Set(state.dispatchedIds);
    const newlyDispatched: string[] = [];

    if (prefs.eventReminders) {
      for (const ev of events) {
        if (!ev.time && ev.reminderMinutes === undefined) continue;
        const leadMins = ev.reminderMinutes ?? prefs.defaultReminderMinutes;
        const targetMs = eventTargetTimestamp(ev);
        const triggerAtMs = targetMs - leadMins * 60_000;
        const dispatchKey = `auto-ev-${ev.id}-${ev.date}-${ev.time ?? "day"}-${leadMins}`;

        if (
          !dispatchedSet.has(dispatchKey) &&
          nowTick >= triggerAtMs &&
          nowTick <= targetMs + 5 * 60_000
        ) {
          newlyDispatched.push(dispatchKey);
          const title = ev.isTest ? `Prova em breve: ${ev.title}` : `Lembrete: ${ev.title}`;
          const body =
            ev.attention ||
            (ev.time ? `Agendado para ${ev.time}.` : "Compromisso agendado para hoje.");

          toast.info(title, { description: body });
          if (prefs.browserEnabled) {
            triggerBrowserNotification(title, body);
          }
        }
      }
    }

    if (prefs.transitAlerts) {
      const todayIso = format(new Date(nowTick), "yyyy-MM-dd") as IsoDate;
      const todayAstro = astroByDay[todayIso];
      const dailyTransitKey = `auto-transit-${todayIso}`;
      if (todayAstro && !dispatchedSet.has(dailyTransitKey)) {
        newlyDispatched.push(dailyTransitKey);
        const moonPos = todayAstro.transits.find((t) => t.name === "Lua");
        const moonSign = moonPos ? signOf(moonPos.lon).sign : "";
        const title = `Clima astral de hoje: Lua ${todayAstro.phase.name}${moonSign ? ` em ${moonSign}` : ""}`;
        const topAspect = todayAstro.aspects[0];
        const body = topAspect
          ? `Destaque individual: ${topAspect.transit.name} ${topAspect.aspect.name} ${topAspect.natal.name}.`
          : `Iluminação lunar de ${todayAstro.phase.illumination}%.`;

        if (prefs.browserEnabled && permission === "granted") {
          triggerBrowserNotification(title, body);
        }
      }
    }

    if (newlyDispatched.length > 0) {
      setState((prev) => {
        const next: PersistedNotifState = {
          ...prev,
          dispatchedIds: [...new Set([...prev.dispatchedIds, ...newlyDispatched])].slice(-200),
        };
        saveState(next);
        return next;
      });
    }
  }, [events, astroByDay, prefs, nowTick, permission, state.dispatchedIds]);

  const markAsRead = useCallback((id: string) => {
    setState((prev) => {
      if (prev.readIds.includes(id)) return prev;
      const next: PersistedNotifState = {
        ...prev,
        readIds: [...prev.readIds, id].slice(-200),
      };
      saveState(next);
      return next;
    });
  }, []);

  const markAllAsRead = useCallback(() => {
    setState((prev) => {
      const allIds = notifications.map((n) => n.id);
      const next: PersistedNotifState = {
        ...prev,
        readIds: [...new Set([...prev.readIds, ...allIds])].slice(-200),
      };
      saveState(next);
      return next;
    });
  }, [notifications]);

  const sendTestNotification = useCallback(() => {
    const title = "Órbita · Alerta de Trânsito & Agenda";
    const body = "Mercúrio favorece revisões focadas agora. Seus lembretes estão ativos!";
    toast.success(title, { description: body });
    if (prefs.browserEnabled && permission === "granted") {
      triggerBrowserNotification(title, body);
    }
  }, [prefs.browserEnabled, permission]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  return {
    notifications,
    unreadCount,
    prefs,
    updatePrefs,
    permission,
    requestPermission,
    markAsRead,
    markAllAsRead,
    sendTestNotification,
  };
}
