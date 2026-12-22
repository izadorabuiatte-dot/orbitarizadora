import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEffect, useState } from "react";
import { aspectTiming, retroPeriod, formatDuration, formatWhen, signOf, skyAspects, zonedToUtc, isFastPlanet, type AspectTiming } from "@/lib/astro";
import type { DayAstro } from "@/lib/use-astro";
import type { Event } from "@/lib/study-planner-store";
import { aspectTip, phaseTip, retroTip } from "@/lib/transit-tips";
import { AspectGlyph, PlanetGlyph } from "@/components/astro-glyphs";

interface Props { date: string | null; astro?: DayAstro; events: Event[]; onClose: () => void }

/** Calendar day details: moon, retrogrades, all sky aspects with suggestions, and the day's commitments. */
export function DayDetailDialog({ date, astro, events, onClose }: Props) {
  const aspects = astro ? skyAspects(astro.transits, 8) : [];
  const retro = astro?.transits.filter((t) => t.retro) ?? [];
  const [timings, setTimings] = useState<(AspectTiming | null)[]>([]);
  const [retros, setRetros] = useState<Record<string, { start: Date; end: Date } | null>>({});
  const key = aspects.map((a) => a.transit.name + a.aspect.name + a.natal.name).join("|");
  useEffect(() => {
    setTimings([]); setRetros({});
    if (!date) return;
    let alive = true;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const noon = zonedToUtc(date, "12:00", tz);
    Promise.all(retro.map(async (t) => [t.name, await retroPeriod(t.name, noon).catch(() => null)] as const))
      .then((r) => alive && setRetros(Object.fromEntries(r)));
    Promise.all(aspects.map((a) => aspectTiming(a, noon).catch(() => null))).then((r) => alive && setTimings(r));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, key, retro.length]);
  return (
    <Dialog open={!!date} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85svh] overflow-y-auto rounded-2xl border border-white/25 bg-[#120b36]/45 bg-gradient-to-br from-white/15 via-white/5 to-transparent text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_20px_50px_-12px_rgba(0,0,0,0.55)] backdrop-blur-2xl backdrop-saturate-150 sm:max-w-lg [&>button]:text-white/80 [&>button]:hover:text-white">
        <DialogHeader>
          <DialogTitle className="capitalize text-white">
            {date ? format(parseISO(date), "EEEE, d 'de' MMMM", { locale: ptBR }) : ""}
          </DialogTitle>
        </DialogHeader>
        {astro ? (
          <div className="space-y-4 text-sm">
            <section>
              <h3 className="inline-flex items-center gap-1.5 font-semibold text-white">
                <PlanetGlyph planet="Lua" className="size-4" />
                <span>{astro.phase.name} · Lua em {signOf(astro.transits[1].lon).sign}</span>
              </h3>
              <p className="text-white/90">{phaseTip(astro.phase.name)}</p>
            </section>
            <Tabs defaultValue="retro" className="w-full">
              <TabsList className="w-full bg-white/15 text-white/85">
                <TabsTrigger value="retro" className="flex-1 gap-1 text-xs data-[state=active]:bg-white data-[state=active]:text-[color:var(--tint-pill-text)]">℞ Retrógrados</TabsTrigger>
                <TabsTrigger value="fast" className="flex-1 text-xs data-[state=active]:bg-white data-[state=active]:text-[color:var(--tint-pill-text)]">Planetas rápidos</TabsTrigger>
                <TabsTrigger value="slow" className="flex-1 text-xs data-[state=active]:bg-white data-[state=active]:text-[color:var(--tint-pill-text)]">Planetas lentos</TabsTrigger>
              </TabsList>
              <TabsContent value="retro" className="space-y-1.5">
                {retro.length ? retro.map((t) => (
                  <p key={t.name}>
                    <span className="inline-flex items-center gap-1 font-medium text-white">
                      <PlanetGlyph planet={t.name} className="size-3.5" />
                      <span>{t.name}:</span>
                    </span>{" "}
                    <span className="text-white/90">{retroTip(t.name)}</span>
                    {retros[t.name] ? <span className="block text-xs text-white/75">Início: {formatWhen(retros[t.name]!.start)} · Fim: {formatWhen(retros[t.name]!.end)} · Duração: {formatDuration(retros[t.name]!.end.getTime() - retros[t.name]!.start.getTime())}</span> : null}
                  </p>
                )) : <p className="text-white/85">Nenhum planeta retrógrado hoje.</p>}
              </TabsContent>
              {[
                { value: "fast", fast: true, planets: "Sol, Lua, Mercúrio, Vênus e Marte" },
                { value: "slow", fast: false, planets: "Júpiter, Saturno, Urano, Netuno, Plutão e Nodo Norte" },
              ].map((group) => {
                const list = aspects.map((a, i) => ({ a, i })).filter(({ a }) => isFastPlanet(a.transit.name) === group.fast);
                return (
                  <TabsContent key={group.value} value={group.value} className="space-y-1.5">
                    <p className="text-xs text-white/75">{group.planets} — no que prestar atenção.</p>
                    {list.length ? list.map(({ a, i }) => (
                      <div key={i}>
                        <p className="font-medium text-white">
                          <span className="mr-1.5 inline-flex items-center gap-1">
                            <PlanetGlyph planet={a.transit.name} className="size-3.5" />
                            <AspectGlyph aspect={a.aspect.name} className="size-3.5 text-white/85" />
                            <PlanetGlyph planet={a.natal.name} className="size-3.5" />
                          </span>
                          {a.transit.name} {a.aspect.name} {a.natal.name} <span className="text-xs text-white/75">(orbe {a.orb.toFixed(1)}°)</span>
                        </p>
                        {timings[i] ? (
                          <p className="text-xs text-white/90">
                            Início: {formatWhen(timings[i]!.start)} · <span className="font-semibold text-white">Exato: {formatWhen(timings[i]!.exact)}</span> · Fim: {formatWhen(timings[i]!.end)} · Duração: {formatDuration(timings[i]!.end.getTime() - timings[i]!.start.getTime())}
                          </p>
                        ) : <p className="text-xs text-white/75">Calculando horários…</p>}
                        <p className="text-white/90">{aspectTip(a)}</p>
                      </div>
                    )) : <p className="text-white/85">Nenhum aspecto exato hoje.</p>}
                  </TabsContent>
                );
              })}
            </Tabs>
            <section className="space-y-1">
              <h3 className="font-semibold text-white">Compromissos</h3>
              {events.length ? events.map((e) => (
                <p key={e.id} className="text-white">• {e.title}{e.attention ? <span className="text-slate-200/95"> — {e.attention}</span> : null}</p>
              )) : <p className="text-white/85">Nenhum compromisso neste dia.</p>}
            </section>
          </div>
        ) : <p className="text-sm text-white/85">Calculando o céu…</p>}
      </DialogContent>
    </Dialog>
  );
}
