import { getWeekDays, type IsoDate } from "@/lib/week-utils";
import type { Event } from "@/lib/study-planner-store";
import type { DayAstro } from "@/lib/use-astro";
import type { Aspect } from "@/lib/astro";

/**
 * The welcome marquee's demo week. Scenery only (the store still starts empty):
 * each day's commitments are picked to "match" that day's real sky, with an
 * amber attention note naming the transit behind it.
 */

interface Draft { title: string; time?: string; isTest?: boolean; description?: string; attention?: string }

const has = (a: Aspect, p: string) => a.transit.name === p || a.natal.name === p;
const other = (a: Aspect, p: string) => (a.transit.name === p ? a.natal.name : a.transit.name);
const hard = (a: Aspect) => a.aspect.name === "quadratura" || a.aspect.name === "oposição";

/** Sky-matched candidates for a day, most relevant first. */
function candidatesFor(astro: DayAstro | undefined): Draft[] {
  const out: Draft[] = [];
  if (!astro) return out;
  const retro = new Set(astro.transits.filter((t) => t.retro).map((t) => t.name));
  if (retro.has("Mercúrio")) {
    out.push({ title: "Prova — Matemática", time: "08:00", isTest: true,
      attention: "Mercúrio retrógrado na casa 3: atenção redobrada, revise as contas" });
  }
  for (const a of astro.aspects) {
    if (has(a, "Mercúrio")) {
      out.push({ title: "Prova de Português", time: "10:00", isTest: true,
        attention: hard(a) ? `Mercúrio ${a.aspect.name} ${other(a, "Mercúrio")}: leia o enunciado duas vezes` : `Mercúrio ${a.aspect.name} ${other(a, "Mercúrio")}: boa memória e clareza` });
      out.push({ title: "Assinar contrato do aluguel", time: "15:00",
        attention: `Mercúrio ${a.aspect.name} ${other(a, "Mercúrio")}: leia cada cláusula com calma` });
    }
    if (has(a, "Marte")) {
      if (hard(a)) out.push({ title: "Cirurgia — pré-operatório", time: "07:00", description: "Hospital, 7h em jejum",
        attention: `Marte ${a.aspect.name} ${other(a, "Marte")}: siga à risca as orientações médicas` });
      else out.push({ title: "Treino de corrida", time: "06:30", attention: `Marte ${a.aspect.name} ${other(a, "Marte")}: energia em alta` });
    }
    if (has(a, "Sol") || has(a, "Júpiter")) {
      out.push({ title: "Apresentação no estágio", time: "14:00", description: "Slides do projeto",
        attention: `${a.transit.name} ${a.aspect.name} ${a.natal.name}: dia de visibilidade, capriche` });
      out.push({ title: "Entrevista de emprego", time: "11:00",
        attention: `${a.transit.name} ${a.aspect.name} ${a.natal.name}: confiança a seu favor` });
    }
    if (has(a, "Vênus")) {
      out.push({ title: hard(a) ? "Conversa importante com o parceiro" : "Jantar de aniversário", time: "20:00",
        attention: `Vênus ${a.aspect.name} ${other(a, "Vênus")}: ${hard(a) ? "escute antes de responder" : "clima leve para encontros"}` });
    }
    if (has(a, "Saturno")) {
      out.push({ title: "Consulta no dentista", time: "09:30",
        attention: `Saturno ${a.aspect.name} ${other(a, "Saturno")}: não adie o que é importante` });
    }
  }
  if (astro.phase.name === "Lua Cheia" || astro.phase.name === "Lua Nova") {
    out.push({ title: "Lembrete: pagar contas do mês", time: "09:00",
      attention: `${astro.phase.name}: bom momento para fechar ciclos` });
  }
  return out;
}

const FILLERS: Draft[] = [
  { title: "Lembrete: ingresso do show de sábado", time: "12:00" },
  { title: "Estudo de Biologia", time: "16:00", description: "Fotossíntese" },
  { title: "Aula de yoga", time: "18:30" },
  { title: "Mercado da semana", time: "17:00" },
  { title: "Consulta médica de rotina", time: "10:30" },
  { title: "Café com amiga", time: "16:30" },
  { title: "Aula de inglês", time: "19:00" },
];

export interface ShowcaseDay { date: IsoDate; events: Event[]; totalMinutes: number }

/** Each commitment appears at most once per week; up to 3 per day. */
export function buildShowcaseWeek(sky: Record<string, DayAstro> = {}): ShowcaseDay[] {
  const used = new Set<string>();
  let filler = 0;
  return getWeekDays(0).map((date, dayIndex) => {
    const picks: Draft[] = [];
    for (const c of candidatesFor(sky[date])) {
      if (picks.length >= 2) break;
      if (used.has(c.title) || (c.isTest && picks.some((p) => p.isTest))) continue;
      used.add(c.title); picks.push(c);
    }
    if (picks.length < 2 && filler < FILLERS.length) { picks.push(FILLERS[filler]); used.add(FILLERS[filler++].title); }
    picks.sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));
    const events = picks.map<Event>((d, order) => ({
      id: `showcase-${dayIndex}-${order}`, date, title: d.title, time: d.time, durationMinutes: 0,
      isTest: d.isTest ?? false, description: d.description, attention: d.attention, order,
    }));
    return { date, events, totalMinutes: 0 };
  });
}
