import { useEffect, useState } from "react";
import { IconSparkles } from "@tabler/icons-react";
import { supabase } from "@/integrations/supabase/client";
import { describeAspect, formatDuration, formatWhen, signOf, isFastPlanet, type NatalChart } from "@/lib/astro";
import type { DayAstro } from "@/lib/use-astro";
import { formatDayHeader, isToday, type IsoDate } from "@/lib/week-utils";
import { cn } from "@/lib/utils";

interface Props {
  name: string | null;
  natal: NatalChart | null;
  days: Record<IsoDate, DayAstro>;
  weekDays: IsoDate[];
}

function buildSummary(natal: NatalChart, day: DayAstro) {
  const natalTxt = natal.points.map((p) => `${p.name} ${signOf(p.lon).label}`).join("; ");
  const asc = natal.asc != null ? `Ascendente ${signOf(natal.asc).label}` : "";
  const transits = day.transits.map((p) => `${p.name} ${signOf(p.lon).label}${p.retro ? " (retrógrado)" : ""}`).join("; ");
  const txt = (list: typeof day.aspects) => list.map((a) => `${describeAspect(a)} (orbe ${a.orb.toFixed(1)}°)`).join("; ") || "nenhum aspecto exato";
  return `Mapa natal: ${natalTxt}. ${asc}.\nTrânsitos do dia: ${transits}.\nFase da lua: ${day.phase.name}.\nAspectos de planetas rápidos (Sol, Lua, Mercúrio, Vênus, Marte): ${txt(day.aspects.filter((a) => isFastPlanet(a.transit.name)))}.\nAspectos de planetas lentos (Júpiter a Plutão): ${txt(day.aspects.filter((a) => !isFastPlanet(a.transit.name)))}.`;
}

export function AstroPanel({ name, natal, days, weekDays }: Props) {
  const [selected, setSelected] = useState<IsoDate>(weekDays.find(isToday) ?? weekDays[0]);
  const [tip, setTip] = useState<Record<IsoDate, { text?: string; error?: string; loading?: boolean }>>({});

  useEffect(() => { setSelected(weekDays.find(isToday) ?? weekDays[0]); }, [weekDays]);

  const day = days[selected];
  const current = tip[selected];

  useEffect(() => {
    if (!natal || !day || current) return;
    setTip((t) => ({ ...t, [selected]: { loading: true } }));
    supabase.functions.invoke("daily-insight", { body: { day: selected, summary: buildSummary(natal, day) } })
      .then(async ({ data, error }) => {
        let msg: string | undefined;
        if (error) {
          try { msg = (await (error as { context?: Response }).context?.json())?.error; } catch { /* ignore */ }
        }
        setTip((t) => ({ ...t, [selected]: error ? { error: msg ?? "Não foi possível gerar a dica agora." } : { text: data.content } }));
      });
  }, [natal, day, selected, current]);

  if (!natal) {
    return <div className="card-tonal rounded-3xl p-5 text-sm text-white/70">Calculando seu mapa…</div>;
  }

  const sun = signOf(natal.points[0].lon);
  const moon = signOf(natal.points[1].lon);
  const asc = natal.asc != null ? signOf(natal.asc) : null;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <section className="card-tonal flex flex-col gap-3 rounded-3xl p-5">
        <h2 className="text-lg font-semibold">{name ? `Mapa de ${name.split(" ")[0]}` : "Seu mapa"}</h2>
        <dl className="grid grid-cols-3 gap-2 text-center">
          {[["☉ Sol", sun], ["☽ Lua", moon], ["AC Ascendente", asc]].map(([label, s]) => (
            <div key={label as string} className="rounded-2xl bg-white/10 px-2 py-3">
              <dt className="text-xs text-white/70">{label as string}</dt>
              <dd className="mt-1 text-base font-semibold">{s ? (s as ReturnType<typeof signOf>).sign : "—"}</dd>
              <dd className="text-xs tabular-nums text-white/60">{s ? `${(s as ReturnType<typeof signOf>).degree}°${String((s as ReturnType<typeof signOf>).minute).padStart(2, "0")}'` : ""}</dd>
            </div>
          ))}
        </dl>
        <details className="text-sm text-white/80">
          <summary className="cursor-pointer text-white/70">Todos os planetas</summary>
          <ul className="mt-2 grid grid-cols-1 gap-1 tabular-nums">
            {natal.points.map((p) => (
              <li key={p.name} className="flex justify-between"><span>{p.glyph} {p.name}{p.retro ? " ℞" : ""}</span><span>{signOf(p.lon).label}</span></li>
            ))}
            {natal.mc != null ? <li className="flex justify-between"><span>MC Meio do Céu</span><span>{signOf(natal.mc).label}</span></li> : null}
          </ul>
        </details>
      </section>

      <section className="card-tonal flex flex-col gap-3 rounded-3xl p-5">
        <div className="flex items-center gap-2">
          <IconSparkles className="size-5" />
          <h2 className="text-lg font-semibold">Dica do dia</h2>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {weekDays.map((d) => (
            <button key={d} type="button" onClick={() => setSelected(d)}
              className={cn("rounded-full px-3 py-1 text-xs font-medium transition-colors", d === selected ? "bg-white text-[color:var(--tint-pill-text)]" : "bg-white/10 text-white/80 hover:bg-white/20")}>
              {formatDayHeader(d)}
            </button>
          ))}
        </div>
        {day ? (
          <>
            <p className="text-sm text-white/70">{day.phase.name} · {day.phase.illumination}% iluminada</p>
            {day.transits.filter((t) => t.retroPeriod).map((t) => (
              <p key={t.name} className="text-xs text-white/70">℞ {t.name} retrógrado: {formatWhen(t.retroPeriod!.start)} → {formatWhen(t.retroPeriod!.end)} ({formatDuration(t.retroPeriod!.end.getTime() - t.retroPeriod!.start.getTime())})</p>
            ))}
          </>
        ) : null}
        <p className="text-[15px] leading-relaxed">
          {current?.text ?? (current?.error ? <span className="text-white/70">{current.error}</span> : <span className="text-white/60">Lendo os astros…</span>)}
        </p>
        {day && day.aspects.length > 0 ? (
          <div className="flex flex-col gap-2 text-sm text-white/80">
            {[
              { title: "Planetas rápidos", fast: true },
              { title: "Planetas lentos", fast: false },
            ].map((group) => {
              const list = day.aspects.filter((a) => isFastPlanet(a.transit.name) === group.fast);
              if (!list.length) return null;
              return (
                <div key={group.title} className="flex flex-col gap-1">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-white/50">{group.title}</h3>
                  <ul className="flex flex-col gap-1">
                    {list.map((a, i) => (
                      <li key={i}>{a.transit.glyph} {a.aspect.glyph} {a.natal.glyph} · {describeAspect(a)} <span className="text-white/50">({a.orb.toFixed(1)}°)</span>
                        {a.timing ? (
                          <span className="block text-xs text-white/60">Início {formatWhen(a.timing.start)} · <b>Exato {formatWhen(a.timing.exact)}</b> · Fim {formatWhen(a.timing.end)} · {formatDuration(a.timing.end.getTime() - a.timing.start.getTime())}</span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        ) : null}
      </section>
    </div>
  );
}
