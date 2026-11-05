import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useEffect, useState } from "react";
import { aspectTiming, retroPeriod, formatDuration, formatWhen, signOf, skyAspects, zonedToUtc, isFastPlanet, type AspectTiming } from "@/lib/astro";
import type { DayAstro } from "@/lib/use-astro";
import type { Event } from "@/lib/study-planner-store";
import { aspectTip, phaseTip, retroTip } from "@/lib/transit-tips";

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
      <DialogContent className="card-glass max-h-[85svh] overflow-y-auto border-0 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="capitalize">
            {date ? format(parseISO(date), "EEEE, d 'de' MMMM", { locale: ptBR }) : ""}
          </DialogTitle>
        </DialogHeader>
        {astro ? (
          <div className="space-y-4 text-sm">
            <section>
              <h3 className="font-semibold">☽ {astro.phase.name} · Lua em {signOf(astro.transits[1].lon).sign}</h3>
              <p className="text-muted-foreground">{phaseTip(astro.phase.name)}</p>
            </section>
            {retro.length ? (
              <section className="space-y-1">
                <h3 className="font-semibold">℞ Retrógrados</h3>
                {retro.map((t) => (
                  <p key={t.name}><span className="font-medium">{t.glyph} {t.name}:</span> <span className="text-muted-foreground">{retroTip(t.name)}</span>
                    {retros[t.name] ? <span className="block text-xs">Início: {formatWhen(retros[t.name]!.start)} · Fim: {formatWhen(retros[t.name]!.end)} · Duração: {formatDuration(retros[t.name]!.end.getTime() - retros[t.name]!.start.getTime())}</span> : null}
                  </p>
                ))}
              </section>
            ) : null}
            <section className="space-y-2">
              <h3 className="font-semibold">Aspectos do dia — no que prestar atenção</h3>
              {aspects.length ? [
                { title: "Planetas rápidos — Sol, Lua, Mercúrio, Vênus, Marte", fast: true },
                { title: "Planetas lentos — Júpiter, Saturno, Urano, Netuno e Plutão", fast: false },
              ].map((group) => {
                const list = aspects.map((a, i) => ({ a, i })).filter(({ a }) => isFastPlanet(a.transit.name) === group.fast);
                return (
                  <div key={group.title} className="space-y-1.5">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{group.title}</h4>
                    {list.length ? list.map(({ a, i }) => (
                      <div key={i}>
                        <p className="font-medium">{a.transit.glyph} {a.aspect.glyph} {a.natal.glyph} {a.transit.name} {a.aspect.name} {a.natal.name} <span className="text-xs text-muted-foreground">(orbe {a.orb.toFixed(1)}°)</span></p>
                        {timings[i] ? (
                          <p className="text-xs">
                            Início: {formatWhen(timings[i]!.start)} · <span className="font-semibold">Exato: {formatWhen(timings[i]!.exact)}</span> · Fim: {formatWhen(timings[i]!.end)} · Duração: {formatDuration(timings[i]!.end.getTime() - timings[i]!.start.getTime())}
                          </p>
                        ) : <p className="text-xs text-muted-foreground">Calculando horários…</p>}
                        <p className="text-muted-foreground">{aspectTip(a)}</p>
                      </div>
                    )) : <p className="text-xs text-muted-foreground">Nenhum aspecto exato hoje.</p>}
                  </div>
                );
              }) : <p className="text-muted-foreground">Nenhum aspecto exato hoje.</p>}
            </section>
            <section className="space-y-1">
              <h3 className="font-semibold">Compromissos</h3>
              {events.length ? events.map((e) => (
                <p key={e.id}>• {e.title}{e.attention ? <span className="text-amber-700"> — {e.attention}</span> : null}</p>
              )) : <p className="text-muted-foreground">Nenhum compromisso neste dia.</p>}
            </section>
          </div>
        ) : <p className="text-sm text-muted-foreground">Calculando o céu…</p>}
      </DialogContent>
    </Dialog>
  );
}
