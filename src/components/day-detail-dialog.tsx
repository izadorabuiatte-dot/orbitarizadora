import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { signOf, skyAspects } from "@/lib/astro";
import type { DayAstro } from "@/lib/use-astro";
import type { Event } from "@/lib/study-planner-store";
import { aspectTip, phaseTip, retroTip } from "@/lib/transit-tips";

interface Props { date: string | null; astro?: DayAstro; events: Event[]; onClose: () => void }

/** Calendar day details: moon, retrogrades, all sky aspects with suggestions, and the day's commitments. */
export function DayDetailDialog({ date, astro, events, onClose }: Props) {
  const aspects = astro ? skyAspects(astro.transits, 8) : [];
  const retro = astro?.transits.filter((t) => t.retro) ?? [];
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
                  <p key={t.name}><span className="font-medium">{t.glyph} {t.name}:</span> <span className="text-muted-foreground">{retroTip(t.name)}</span></p>
                ))}
              </section>
            ) : null}
            <section className="space-y-2">
              <h3 className="font-semibold">Aspectos do dia — no que prestar atenção</h3>
              {aspects.length ? aspects.map((a, i) => (
                <div key={i}>
                  <p className="font-medium">{a.transit.glyph} {a.aspect.glyph} {a.natal.glyph} {a.transit.name} {a.aspect.name} {a.natal.name} <span className="text-xs text-muted-foreground">(orbe {a.orb.toFixed(1)}°)</span></p>
                  <p className="text-muted-foreground">{aspectTip(a)}</p>
                </div>
              )) : <p className="text-muted-foreground">Nenhum aspecto exato hoje.</p>}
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
