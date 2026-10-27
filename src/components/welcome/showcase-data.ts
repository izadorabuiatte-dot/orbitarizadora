import { getWeekDays, type IsoDate } from "@/lib/week-utils";
import type { Event } from "@/lib/study-planner-store";
import type { DayAstro } from "@/lib/use-astro";
import type { Aspect } from "@/lib/astro";

/**
 * The welcome marquee's demo week. Scenery only (the store still starts empty):
 * each day's commitments are picked to "match" that day's real sky, with an
 * amber attention note naming the transit behind it.
 */

interface Draft { title: string; durationMinutes: number; isTest?: boolean; description?: string; attention?: string }

const has = (a: Aspect, p: string) => a.transit.name === p || a.natal.name === p;
const other = (a: Aspect, p: string) => (a.transit.name === p ? a.natal.name : a.transit.name);
const hard = (a: Aspect) => a.aspect.name === "quadratura" || a.aspect.name === "oposição";

function draftsFor(astro: DayAstro | undefined, dayIndex: number): Draft[] {
  const out: Draft[] = [];
  if (!astro) return out;
  const retro = new Set(astro.transits.filter((t) => t.retro).map((t) => t.name));

  if (retro.has("Mercúrio") && dayIndex % 2 === 0) {
    out.push({ title: "Prova de colégio — Matemática", durationMinutes: 0, isTest: true,
      attention: "Mercúrio retrógrado na casa 3: atenção redobrada, revise as contas" });
  }
  for (const a of astro.aspects) {
    if (out.length >= 3) break;
    if (has(a, "Mercúrio") && !out.some((d) => d.isTest)) {
      out.push({ title: "Prova de Português", durationMinutes: 0, isTest: true,
        attention: hard(a) ? `Mercúrio ${a.aspect.name} ${other(a, "Mercúrio")}: leia o enunciado duas vezes` : `Mercúrio ${a.aspect.name} ${other(a, "Mercúrio")}: boa memória e clareza` });
    } else if (has(a, "Marte") && hard(a)) {
      out.push({ title: "Cirurgia — pré-operatório", durationMinutes: 120, description: "Hospital, 7h em jejum",
        attention: `Marte ${a.aspect.name} ${other(a, "Marte")}: siga à risca as orientações médicas` });
    } else if (has(a, "Sol") || has(a, "Júpiter")) {
      out.push({ title: "Apresentação no estágio", durationMinutes: 60, description: "Slides do projeto",
        attention: `${a.transit.name} ${a.aspect.name} ${a.natal.name}: dia de visibilidade, capriche` });
    } else if (has(a, "Vênus") && !hard(a)) {
      out.push({ title: "Jantar de aniversário", durationMinutes: 120,
        attention: `Vênus ${a.aspect.name} ${other(a, "Vênus")}: clima leve para encontros` });
    } else if (has(a, "Saturno")) {
      out.push({ title: "Reunião de prazos no trabalho", durationMinutes: 45,
        attention: `Saturno ${a.aspect.name} ${other(a, "Saturno")}: organize a agenda antes` });
    }
  }
  if (astro.phase.name === "Lua Cheia" || astro.phase.name === "Lua Nova") {
    out.push({ title: "Lembrete: pagar contas do mês", durationMinutes: 15,
      attention: `${astro.phase.name}: bom momento para fechar ciclos` });
  }
  if (out.length === 0) {
    out.push({ title: "Lembrete: ingresso do show de sábado", durationMinutes: 10 });
    if (dayIndex % 3 === 0) out.push({ title: "Estudo de Biologia", durationMinutes: 45, description: "Fotossíntese" });
  }
  return out.filter((d, i) => out.findIndex((o) => o.title === d.title) === i).slice(0, 3);
}

export interface ShowcaseDay { date: IsoDate; events: Event[]; totalMinutes: number }

export function buildShowcaseWeek(sky: Record<string, DayAstro> = {}): ShowcaseDay[] {
  return getWeekDays(0).map((date, dayIndex) => {
    const events = draftsFor(sky[date], dayIndex).map<Event>((d, order) => ({
      id: `showcase-${dayIndex}-${order}`, date, title: d.title, durationMinutes: d.durationMinutes,
      isTest: d.isTest ?? false, description: d.description, attention: d.attention, order,
    }));
    return { date, events, totalMinutes: events.filter((e) => !e.isTest).reduce((s, e) => s + e.durationMinutes, 0) };
  });
}
