import { useEffect, useState } from "react";
import { describeAspect, formatDuration, formatWhen, signOf, isFastPlanet, type NatalChart } from "@/lib/astro";
import type { DayAstro } from "@/lib/use-astro";
import { formatDayHeader, isToday, type IsoDate } from "@/lib/week-utils";
import { cn } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AspectGlyph, PlanetGlyph } from "@/components/astro-glyphs";
import { AstroMandala } from "@/components/astro-mandala";

interface Props {
  name: string | null;
  natal: NatalChart | null;
  days: Record<IsoDate, DayAstro>;
  weekDays: IsoDate[];
  timeZone?: string;
  className?: string;
}

export function AstroPanel({ name, natal, days, weekDays, timeZone, className }: Props) {
  const resolvedTz = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Sao_Paulo";
  const [selected, setSelected] = useState<IsoDate>(weekDays.find(isToday) ?? weekDays[0]);

  useEffect(() => { setSelected(weekDays.find(isToday) ?? weekDays[0]); }, [weekDays]);

  const day = days[selected];

  if (!natal) {
    return <div className="card-tonal rounded-3xl p-5 text-sm text-white/70">Calculando seu mapa…</div>;
  }

  const sun = signOf(natal.points[0].lon);
  const moon = signOf(natal.points[1].lon);
  const asc = natal.asc != null ? signOf(natal.asc) : null;

  return (
    <div className={cn("flex flex-col gap-4 w-full", className)}>
      <section className="card-tonal flex flex-col gap-3 rounded-3xl p-5">
        <h2 className="text-lg font-semibold">{name ? `Mapa de ${name.split(" ")[0]}` : "Seu mapa"}</h2>
        <dl className="grid grid-cols-3 gap-2 text-center">
          {[
            { label: "Sol", planet: "Sol", sign: sun },
            { label: "Lua", planet: "Lua", sign: moon },
            { label: "Ascendente", planet: "AC", sign: asc },
          ].map(({ label, planet, sign: s }) => (
            <div key={label} className="rounded-2xl bg-white/10 px-2 py-3">
              <dt className="inline-flex items-center justify-center gap-1 text-xs text-white/70">
                <PlanetGlyph planet={planet} className="size-3.5" />
                <span>{label}</span>
              </dt>
              <dd className="mt-1 text-base font-semibold">{s ? s.sign : "—"}</dd>
              <dd className="text-xs tabular-nums text-white/60">{s ? `${s.degree}°${String(s.minute).padStart(2, "0")}'` : ""}</dd>
            </div>
          ))}
        </dl>
        <details className="text-sm text-white/80">
          <summary className="cursor-pointer text-white/70">Todos os planetas</summary>
          <ul className="mt-2 grid grid-cols-1 gap-1 tabular-nums">
            {natal.points.map((p) => (
              <li key={p.name} className="flex justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <PlanetGlyph planet={p.name} className="size-3.5 text-white/85" />
                  <span>{p.name}{p.retro ? " ℞" : ""}</span>
                </span>
                <span>{signOf(p.lon).label}</span>
              </li>
            ))}
            {natal.mc != null ? (
              <li className="flex justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <PlanetGlyph planet="MC" className="size-3.5 text-white/85" />
                  <span>Meio do Céu</span>
                </span>
                <span>{signOf(natal.mc).label}</span>
              </li>
            ) : null}
          </ul>
        </details>
      </section>

      <AstroMandala
        natal={natal}
        selectedDay={selected}
        fallbackTransits={day?.transits}
        timeZone={resolvedTz}
      />

      <section className="card-tonal flex flex-col gap-3 rounded-3xl p-5">
        <h2 className="text-lg font-semibold">Trânsitos individuais</h2>
        <div className="flex flex-wrap gap-1.5">
          {weekDays.map((d) => (
            <button key={d} type="button" onClick={() => setSelected(d)}
              className={cn("rounded-full px-3 py-1 text-xs font-medium transition-colors", d === selected ? "bg-white text-[color:var(--tint-pill-text)]" : "bg-white/10 text-white/80 hover:bg-white/20")}>
              {formatDayHeader(d)}
            </button>
          ))}
        </div>
        {day ? <p className="text-sm text-white/70">{day.phase.name} · {day.phase.illumination}% iluminada</p> : null}
        {day ? (
          <Tabs defaultValue="retro" className="w-full text-sm text-white/80">
            <TabsList className="w-full bg-white/10 text-white/70">
              <TabsTrigger value="retro" className="flex-1 text-xs data-[state=active]:bg-white data-[state=active]:text-[color:var(--tint-pill-text)]">℞ Retrógrados</TabsTrigger>
              <TabsTrigger value="fast" className="flex-1 text-xs data-[state=active]:bg-white data-[state=active]:text-[color:var(--tint-pill-text)]">Rápidos</TabsTrigger>
              <TabsTrigger value="slow" className="flex-1 text-xs data-[state=active]:bg-white data-[state=active]:text-[color:var(--tint-pill-text)]">Lentos</TabsTrigger>
            </TabsList>
            <TabsContent value="retro" className="flex flex-col gap-1">
              {day.transits.filter((t) => t.retro).length ? day.transits.filter((t) => t.retro).map((t) => (
                <p key={t.name}>
                  <span className="inline-flex items-center gap-1.5">
                    <span>℞</span>
                    <PlanetGlyph planet={t.name} className="size-3.5 text-white/90" />
                    <span>{t.name} retrógrado</span>
                  </span>
                  {t.retroPeriod ? <span className="block text-xs text-white/60">{formatWhen(t.retroPeriod.start)} → {formatWhen(t.retroPeriod.end)} ({formatDuration(t.retroPeriod.end.getTime() - t.retroPeriod.start.getTime())})</span> : null}
                </p>
              )) : <p className="text-white/60">Nenhum planeta retrógrado neste dia.</p>}
            </TabsContent>
            {[
              { value: "fast", fast: true },
              { value: "slow", fast: false },
            ].map((group) => {
              const list = day.aspects.filter((a) => isFastPlanet(a.transit.name) === group.fast);
              return (
                <TabsContent key={group.value} value={group.value}>
                  {!list.length ? <p className="text-white/60">Nenhum aspecto exato neste dia.</p> : null}
                  <ul className="flex flex-col gap-1">
                    {list.map((a, i) => (
                      <li key={i}>
                        <span className="inline-flex items-center gap-1">
                          <PlanetGlyph planet={a.transit.name} className="size-3.5 text-white/90" />
                          <AspectGlyph aspect={a.aspect.name} className="size-3.5 text-white/75" />
                          <PlanetGlyph planet={a.natal.name} className="size-3.5 text-white/90" />
                        </span>
                        {" · "}
                        {describeAspect(a)} <span className="text-white/50">({a.orb.toFixed(1)}°)</span>
                        {a.timing ? (
                          <span className="block text-xs text-white/60">Início {formatWhen(a.timing.start)} · <b>Exato {formatWhen(a.timing.exact)}</b> · Fim {formatWhen(a.timing.end)} · {formatDuration(a.timing.end.getTime() - a.timing.start.getTime())}</span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </TabsContent>
              );
            })}
          </Tabs>
        ) : null}
      </section>
    </div>
  );
}
