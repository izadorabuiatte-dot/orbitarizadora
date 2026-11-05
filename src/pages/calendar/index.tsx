import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { IconChevronLeft, IconChevronRight, IconLayoutColumns } from "@tabler/icons-react";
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
import { GlassSettingsButton } from "@/components/glass-settings-button";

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
  const [sky, setSky] = useState<Record<string, DayAstro>>({});
  const [open, setOpen] = useState<string | null>(null);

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

  const countByDay = useMemo(() => {
    const m: Record<string, number> = {};
    for (const e of events) m[e.date] = (m[e.date] ?? 0) + 1;
    return m;
  }, [events]);

  const ghost = "size-10 p-0 text-white hover:bg-white/10 hover:text-white";

  return (
    <CalcCanvas
      appName="AstraPlan"
      tint="galaxy"
      icon={<AppIcon bare icon={<NatalChartIcon size={22} />} className="size-6" />}
      actions={
        <>
        <GlassSettingsButton />
        <Button variant="ghost" asChild className={ghost} title="Planner da semana" aria-label="Planner da semana">
          <Link to="/plan"><IconLayoutColumns className="size-4" /></Link>
        </Button>
        </>
      }
      className="max-w-7xl gap-6"
    >
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" aria-label="Mês anterior" onClick={() => setOffset((o) => o - 1)} className="size-10 text-white hover:bg-white/10 hover:text-white">
          <IconChevronLeft className="size-6" />
        </Button>
        <h1 className="type-h1 capitalize">{format(month, "MMMM yyyy", { locale: ptBR })}</h1>
        <Button variant="ghost" size="icon" aria-label="Próximo mês" onClick={() => setOffset((o) => o + 1)} className="size-10 text-white hover:bg-white/10 hover:text-white">
          <IconChevronRight className="size-6" />
        </Button>
        {offset !== 0 ? (
          <Button variant="outline" size="sm" onClick={() => setOffset(0)} className="ml-auto border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white">Hoje</Button>
        ) : null}
      </div>

      <div className="card-tonal rounded-3xl p-2 sm:p-4">
        <div className="grid grid-cols-7 gap-1 pb-2 text-center text-xs font-medium uppercase tracking-wide text-white/60 sm:gap-2">
          {WEEKDAYS.map((w) => <span key={w}>{w}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {days.map((d) => {
            const a = sky[d];
            const inMonth = isSameMonth(parseISO(d), month);
            const retro = a?.transits.filter((t) => t.retro) ?? [];
            const asp = a?.aspects[0];
            const idx = a ? PHASES.indexOf(a.phase.name) : -1;
            return (
              <button
                type="button"
                key={d}
                onClick={() => setOpen(d)}
                aria-label={`Ver detalhes de ${d}`}
                className={cn(
                  "card-glass cursor-pointer text-left transition-transform hover:scale-[1.03] flex min-h-20 flex-col gap-0.5 rounded-xl p-1.5 text-foreground sm:min-h-28 sm:p-2",
                  !inMonth && "opacity-40",
                  isToday(d) && "outline outline-2 outline-white",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold tabular-nums">{format(parseISO(d), "d")}</span>
                  {a ? <span className="text-sm" title={a.phase.name}>{PHASE_EMOJI[idx]}</span> : null}
                </div>
                {a ? (
                  <>
                    <span className="truncate text-[10px] text-muted-foreground sm:text-xs" title={`Lua em ${signOf(a.transits[1].lon).sign}`}>
                      ☽ {signOf(a.transits[1].lon).sign.slice(0, 3)}
                    </span>
                    {retro.length ? (
                      <span className="truncate text-[10px] font-medium text-amber-700 sm:text-xs" title={`Retrógrados: ${retro.map((t) => t.name).join(", ")}`}>
                        ℞ {retro.map((t) => t.glyph).join("")}
                      </span>
                    ) : null}
                    {asp ? (
                      <span className="hidden truncate text-xs text-muted-foreground sm:block" title={`${asp.transit.name} ${asp.aspect.name} ${asp.natal.name}`}>
                        {asp.transit.glyph}{asp.aspect.glyph}{asp.natal.glyph}
                      </span>
                    ) : null}
                  </>
                ) : null}
                {countByDay[d] ? (
                  <span className="mt-auto self-start rounded-full bg-primary/15 px-1.5 text-[10px] font-medium text-primary">
                    {countByDay[d]} {countByDay[d] === 1 ? "compromisso" : "compr."}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
      <DayDetailDialog date={open} astro={open ? sky[open] : undefined} events={open ? events.filter((e) => e.date === open) : []} onClose={() => setOpen(null)} />
      <p className="text-sm text-white/70">Toque em um dia para ver os detalhes. 🌑 fase da Lua · ☽ signo da Lua · ℞ planetas retrógrados · aspecto mais exato do dia entre os planetas</p>
    </CalcCanvas>
  );
}
