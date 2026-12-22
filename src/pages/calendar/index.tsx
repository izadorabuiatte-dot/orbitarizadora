import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { IconCalendarEvent, IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { GlowingBookIcon } from "@/components/glowing-book-icon";
import {
  addDays, addMonths, endOfMonth, endOfWeek, format, isSameMonth, parseISO, startOfMonth, startOfWeek,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { NatalChartIcon } from "@/components/tools/natal-chart-icon";
import { CalcCanvas } from "@/components/tools/calc-canvas";
import { AppIcon } from "@/components/tools/app-icon";
import { Button } from "@/components/base/button";
import { computeTransits, moonPhase, signOf, skyAspects, PHASES } from "@/lib/astro";
import type { DayAstro } from "@/lib/use-astro";
import { useStudyPlannerStore } from "@/lib/study-planner-store";
import { isToday } from "@/lib/week-utils";
import { cn } from "@/lib/utils";
import { DayDetailDialog } from "@/components/day-detail-dialog";
import { AspectGlyph, PlanetGlyph } from "@/components/astro-glyphs";
import { GoogleCalendarDialog } from "@/components/google-calendar-dialog";
import { useAuth } from "@/lib/auth";
import { fetchGoogleCalendarEvents, gcalEventDate, type GoogleCalendarEvent } from "@/lib/google-calendar";
import type { IsoDate } from "@/lib/week-utils";

const PHASE_EMOJI = ["🌑", "🌒", "🌓", "🌔", "🌕", "🌖", "🌗", "🌘"];
/** Three-letter Moon-sign tags for the month grid (a plain slice would cut "Leão" into "Leã"). */
const SIGN_ABBR: Record<string, string> = {
  "Áries": "Ári", "Touro": "Tou", "Gêmeos": "Gêm", "Câncer": "Can", "Leão": "Leão", "Virgem": "Vir",
  "Libra": "Lib", "Escorpião": "Esc", "Sagitário": "Sag", "Capricórnio": "Cap", "Aquário": "Aqu", "Peixes": "Pei",
};
const signAbbr = (sign: string) => SIGN_ABBR[sign] ?? sign.slice(0, 3);
const WEEKDAYS = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];

/** Month view (`/calendario`): every day's moon phase, Moon sign, retrogrades and tightest sky aspect. */
export default function CalendarPage() {
  const [offset, setOffset] = useState(0);
  const { events } = useStudyPlannerStore();
  const month = useMemo(() => addMonths(startOfMonth(new Date()), offset), [offset]);
  const days = useMemo(() => {
    const out: string[] = [];
    const end = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
    for (let d = startOfWeek(month, { weekStartsOn: 1 }); d <= end; d = addDays(d, 1)) out.push(format(d, "yyyy-MM-dd"));
    return out;
  }, [month]);
  const { calendarToken } = useAuth();
  const [sky, setSky] = useState<Record<string, DayAstro>>({});
  const [open, setOpen] = useState<string | null>(null);
  const [gcalOpen, setGcalOpen] = useState(false);
  const [gcalEvents, setGcalEvents] = useState<GoogleCalendarEvent[]>([]);

  useEffect(() => {
    let alive = true;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    (async () => {
      const out: Record<string, DayAstro> = {};
      for (const d of days) {
        const t = await computeTransits(d, tz);
        out[d] = { transits: t, phase: moonPhase(t), aspects: skyAspects(t, 1) };
      }
      if (alive) setSky(out);
    })().catch(() => undefined);
    return () => { alive = false; };
  }, [days]);

  useEffect(() => {
    if (!calendarToken || days.length === 0) {
      setGcalEvents([]);
      return;
    }
    let alive = true;
    fetchGoogleCalendarEvents(calendarToken, days[0], days[days.length - 1])
      .then((items) => {
        if (alive) setGcalEvents(items);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [calendarToken, days]);

  const gcalCountByDay = useMemo(() => {
    const m: Record<string, number> = {};
    for (const ev of gcalEvents) {
      const d = gcalEventDate(ev);
      if (d) m[d] = (m[d] ?? 0) + 1;
    }
    return m;
  }, [gcalEvents]);

  const countByDay = useMemo(() => {
    const m: Record<string, number> = {};
    for (const e of events) m[e.date] = (m[e.date] ?? 0) + 1;
    return m;
  }, [events]);

  const ghost = "liquid-glass-pill glass-bar-btn text-white hover:text-white";

  return (
    <CalcCanvas
      appName="Órbita"
      tint="galaxy"
      icon={<AppIcon bare icon={<NatalChartIcon size={32} />} className="size-8 shrink-0" />}
      actions={
        <>
          <Button
            variant="ghost"
            className={cn(
              ghost,
              calendarToken && "liquid-glass-pill-active border-cyan-300/60",
            )}
            onClick={() => setGcalOpen(true)}
            title="Google Agenda"
            aria-label="Google Agenda"
          >
            <IconCalendarEvent className="glass-bar-btn-icon size-4 shrink-0 text-cyan-300 drop-shadow-[0_0_5px_currentColor]" />
            <span className="glass-bar-btn-label">Google Agenda</span>
          </Button>
          <Button variant="ghost" asChild className={ghost} title="Planner" aria-label="Planner">
            <Link to="/plan">
              <GlowingBookIcon className="glass-bar-btn-icon" />
              <span className="glass-bar-btn-label">Planner</span>
            </Link>
          </Button>
        </>
      }
      className="max-w-7xl gap-4 sm:gap-6 px-3 sm:px-6"
    >
      <div className="flex min-w-0 items-center gap-2">
        <Button variant="ghost" size="icon" aria-label="Mês anterior" onClick={() => setOffset((o) => o - 1)} className="liquid-glass-pill size-9 shrink-0 text-white hover:text-white">
          <IconChevronLeft className="size-5" />
        </Button>
        <h1 className="font-headline min-w-0 truncate text-xl font-normal tracking-tight capitalize sm:text-3xl md:text-4xl">{format(month, "MMMM yyyy", { locale: ptBR })}</h1>
        <Button variant="ghost" size="icon" aria-label="Próximo mês" onClick={() => setOffset((o) => o + 1)} className="liquid-glass-pill size-9 shrink-0 text-white hover:text-white">
          <IconChevronRight className="size-5" />
        </Button>
        {offset !== 0 ? (
          <Button variant="ghost" size="sm" onClick={() => setOffset(0)} className="liquid-glass-pill ml-auto shrink-0 px-3.5 text-white hover:text-white">Hoje</Button>
        ) : null}
      </div>

      <div className="card-tonal w-full min-w-0 overflow-hidden rounded-2xl p-1.5 sm:rounded-3xl sm:p-3 md:p-4">
        <div className="grid grid-cols-7 gap-1 pb-1.5 text-center text-[10px] font-medium uppercase tracking-wide text-white/60 sm:gap-2 sm:pb-2 sm:text-xs">
          {WEEKDAYS.map((w) => <span key={w} className="min-w-0 truncate">{w}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {days.map((d) => {
            const a = sky[d];
            const inMonth = isSameMonth(parseISO(d), month);
            const retro = a?.transits.filter((t) => t.retro) ?? [];
            const asp = a?.aspects[0];
            const idx = a ? PHASES.indexOf(a.phase.name) : -1;
            const moon = a ? signOf(a.transits[1].lon).sign : null;
            return (
              <button
                type="button"
                key={d}
                onClick={() => setOpen(d)}
                aria-label={`Ver detalhes de ${d}`}
                className={cn(
                  "group card-night min-w-0 overflow-hidden cursor-pointer text-left transition-transform hover:scale-[1.03] flex min-h-[3.75rem] sm:min-h-20 md:min-h-24 [@media(orientation:landscape)_and_(max-height:560px)]:min-h-14 flex-col gap-0.5 rounded-lg sm:rounded-xl p-1 sm:p-1.5 md:p-2 text-white",
                  !inMonth && "opacity-45",
                  isToday(d) && "outline outline-2 outline-white",
                )}
              >
                <div className="flex min-w-0 items-center justify-between gap-0.5 sm:gap-1">
                  <span className="text-xs sm:text-sm font-semibold tabular-nums text-white">{format(parseISO(d), "d")}</span>
                  {a && moon ? (
                    <span
                      className="flex min-w-0 items-center gap-0.5 sm:gap-1 text-xs sm:text-sm"
                      title={`Lua ${a.phase.name} · Lua em ${moon}`}
                    >
                      <span aria-hidden className="moon-ice shrink-0">{PHASE_EMOJI[idx]}</span>
                      <span className="hidden min-[440px]:inline truncate text-[9px] font-medium text-white sm:text-xs">{signAbbr(moon)}</span>
                    </span>
                  ) : null}
                </div>
                {retro.length ? (
                  <span className="neon inline-flex min-w-0 max-w-full items-center gap-0.5 truncate text-[9px] font-medium text-cyan-300 sm:text-xs" title={`Retrógrados: ${retro.map((t) => t.name).join(", ")}`}>
                    <span>℞</span>
                    {retro.slice(0, 2).map((t) => (
                      <PlanetGlyph key={t.name} planet={t.name} className="size-2.5 sm:size-3" />
                    ))}
                  </span>
                ) : null}
                {asp ? (
                  <span className="neon hidden min-w-0 max-w-full items-center gap-0.5 truncate text-xs text-fuchsia-300 md:inline-flex" title={`${asp.transit.name} ${asp.aspect.name} ${asp.natal.name}`}>
                    <PlanetGlyph planet={asp.transit.name} className="size-3" />
                    <AspectGlyph aspect={asp.aspect.name} className="size-3" />
                    <PlanetGlyph planet={asp.natal.name} className="size-3" />
                  </span>
                ) : null}
                {countByDay[d] || gcalCountByDay[d] ? (
                  <span
                    className="mt-1 mr-1.5 flex flex-col items-center gap-1.5 self-end"
                    title={`${countByDay[d] ?? 0} no planner · ${gcalCountByDay[d] ?? 0} no Google Agenda`}
                    aria-label={`${countByDay[d] ?? 0} no planner`}
                  >
                    {Array.from({ length: countByDay[d] ?? 0 }, (_, i) => (
                      <span
                        key={`p-${i}`}
                        aria-hidden
                        style={{ animationDelay: `${i * 150}ms` }}
                        className="size-1 rounded-full bg-white/75 shadow-[0_0_6px_1.5px_rgba(255,255,255,0.5)] transition-all duration-300 group-hover:animate-pulse group-hover:scale-125 group-hover:bg-white group-hover:shadow-[0_0_8px_2px_rgba(255,255,255,0.8)]"
                      />
                    ))}
                    {Array.from({ length: Math.min(gcalCountByDay[d] ?? 0, 3) }, (_, i) => (
                      <span
                        key={`g-${i}`}
                        aria-hidden
                        className="size-1 rounded-full bg-cyan-300 shadow-[0_0_6px_1.5px_rgba(103,232,249,0.7)]"
                      />
                    ))}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
      <DayDetailDialog date={open} astro={open ? sky[open] : undefined} events={open ? events.filter((e) => e.date === open) : []} onClose={() => setOpen(null)} />
      <GoogleCalendarDialog
        open={gcalOpen}
        onOpenChange={setGcalOpen}
        startDate={days[0] as IsoDate}
        endDate={days[days.length - 1] as IsoDate}
        rangeLabel={format(month, "MMMM yyyy", { locale: ptBR })}
        onEventsUpdated={setGcalEvents}
      />
      <p className="text-sm text-white/70">Toque em um dia para ver os detalhes. <span aria-hidden className="moon-ice">🌑</span> fase da Lua com o signo ao lado · ℞ planetas retrógrados · aspecto mais exato do dia entre os planetas</p>
    </CalcCanvas>
  );
}
