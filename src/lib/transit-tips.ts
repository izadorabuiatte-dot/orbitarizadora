import type { Aspect } from "@/lib/astro";
import type { DayAstro } from "@/lib/use-astro";

/** Short "what to watch for" suggestions for each sky event (Portuguese). */
const THEMES: Record<string, string> = {
  "Sol": "identidade, energia e visibilidade",
  "Lua": "emoções, rotina e bem-estar",
  "Mercúrio": "comunicação, estudos, contratos e deslocamentos",
  "Vênus": "afetos, dinheiro e prazer",
  "Marte": "ação, impulso, esforço físico e conflitos",
  "Júpiter": "oportunidades, expansão e otimismo",
  "Saturno": "responsabilidades, prazos e limites",
  "Urano": "mudanças súbitas e imprevistos",
  "Netuno": "intuição, sonhos e confusões",
  "Plutão": "transformações profundas e poder",
  "Nodo Norte": "direção de vida, propósito e evolução",
};

const MOOD: Record<string, string> = {
  "conjunção": "Os temas se fundem e ficam intensos",
  "sextil": "Há uma porta aberta, mas é preciso agir",
  "trígono": "Fluidez natural — aproveite",
  "quadratura": "Tensão que pede ajuste e paciência",
  "oposição": "Busque equilíbrio entre os dois lados",
};

export function aspectTip(a: Aspect): string {
  return `${MOOD[a.aspect.name] ?? ""}: ${THEMES[a.transit.name] ?? a.transit.name} × ${THEMES[a.natal.name] ?? a.natal.name}.`;
}

const RETRO: Record<string, string> = {
  "Mercúrio": "Revise mensagens, provas e contratos; confirme horários e faça backup.",
  "Vênus": "Evite grandes compras ou mudanças de visual; reavalie relações.",
  "Marte": "Evite começar brigas ou projetos novos; retome o que ficou parado.",
  "Júpiter": "Reveja metas e crenças antes de expandir.",
  "Saturno": "Revise compromissos e estruturas da sua vida.",
  "Urano": "Mudanças internas antes das externas.",
  "Netuno": "Cuidado com ilusões; confirme as informações.",
  "Plutão": "Momento de olhar para o que precisa ser deixado para trás.",
};
export const retroTip = (name: string) => RETRO[name] ?? "Momento de revisão.";

const PHASE: Record<string, string> = {
  "Lua Nova": "Plante intenções e comece projetos.",
  "Lua Crescente": "Dê os primeiros passos no que planejou.",
  "Quarto Crescente": "Supere obstáculos e ajuste a rota.",
  "Crescente Gibosa": "Refine os detalhes.",
  "Lua Cheia": "Colha resultados e feche ciclos; emoções à flor da pele.",
  "Minguante Gibosa": "Compartilhe o que aprendeu.",
  "Quarto Minguante": "Libere o que não serve mais.",
  "Lua Minguante": "Descanse e organize antes do novo ciclo.",
};
export const phaseTip = (name: string) => PHASE[name] ?? "";

const isHardAspect = (a: Aspect) => a.aspect.name === "quadratura" || a.aspect.name === "oposição";
const involves = (a: Aspect, planet: string) => a.transit.name === planet || a.natal.name === planet;

/**
 * Generates a concise, practical tip for a specific commitment using the
 * user's individual transits (retrogrades + natal aspects) for that day.
 */
export function generateCommitmentTip(title: string, isTest: boolean, astro?: DayAstro): string | undefined {
  if (!astro) return undefined;
  const q = title.toLowerCase();
  const retro = new Set(astro.transits.filter((t) => t.retro).map((t) => t.name));
  const findAspect = (...planets: string[]) =>
    astro.aspects.find((a) => planets.some((p) => involves(a, p)));

  const exam = isTest || /\b(prova|exame|simulado|teste|avalia[çc][aã]o)\b/.test(q);
  const work = /\b(apresenta[çc][aã]o|entrevista|reuni[aã]o|est[aá]gio|trabalho|pitch|semin[aá]rio)\b/.test(q);
  const contract = /\b(contrato|assinar|assinatura|banco|matr[ií]cula|documento)\b/.test(q);
  const health = /\b(m[eé]dic[oa]|consulta|dentista|cirurgia|exame|terapia|psic[oó]log)\b/.test(q);
  const workout = /\b(treino|corrida|academia|yoga|pilates|nata[çc][aã]o|esporte)\b/.test(q);
  const social = /\b(encontro|jantar|caf[eé]|conversa|anivers[aá]rio|festa)\b/.test(q);
  const study = /\b(estudo|revis[aã]o|revisar|aula|leitura|resumo|exerc[ií]cio)\b/.test(q);

  if (exam) {
    if (retro.has("Mercúrio")) {
      return "Mercúrio retrógrado: atenção dobrada no enunciado, revise as contas, leve calculadora e saia mais cedo.";
    }
    const a = findAspect("Mercúrio", "Saturno", "Marte") ?? astro.aspects[0];
    if (a) {
      return isHardAspect(a)
        ? `${a.transit.name} ${a.aspect.name} ${a.natal.name}: leia cada questão duas vezes, separe o material na véspera e saia mais cedo.`
        : `${a.transit.name} ${a.aspect.name} ${a.natal.name}: mente ágil e foco — revise os pontos principais e confie no preparo.`;
    }
  }

  if (contract) {
    if (retro.has("Mercúrio")) {
      return "Mercúrio retrógrado: leia cada cláusula duas vezes e confirme datas e valores antes de assinar.";
    }
    const a = findAspect("Mercúrio", "Saturno") ?? astro.aspects[0];
    if (a) {
      return `${a.transit.name} ${a.aspect.name} ${a.natal.name}: confira prazos, termos e detalhes com calma.`;
    }
  }

  if (work) {
    if (retro.has("Mercúrio")) {
      return "Mercúrio retrógrado: confirme horário, link ou sala e leve uma cópia extra do material.";
    }
    const a = findAspect("Sol", "Júpiter", "Mercúrio") ?? astro.aspects[0];
    if (a) {
      return isHardAspect(a)
        ? `${a.transit.name} ${a.aspect.name} ${a.natal.name}: seja objetivo, escute antes de responder e confirme o combinado.`
        : `${a.transit.name} ${a.aspect.name} ${a.natal.name}: visibilidade e comunicação a seu favor — capriche na preparação.`;
    }
  }

  if (health) {
    const a = findAspect("Marte", "Saturno", "Lua") ?? astro.aspects[0];
    if (retro.has("Marte") || (a && involves(a, "Marte") && isHardAspect(a))) {
      return `${a ? `${a.transit.name} ${a.aspect.name} ${a.natal.name}` : "Marte retrógrado"}: siga as orientações médicas à risca, leve exames e saia sem pressa.`;
    }
    if (a) {
      return `${a.transit.name} ${a.aspect.name} ${a.natal.name}: anote suas dúvidas antes e leve documentos necessários.`;
    }
  }

  if (workout) {
    const a = findAspect("Marte", "Sol") ?? astro.aspects[0];
    if (retro.has("Marte") || (a && involves(a, "Marte") && isHardAspect(a))) {
      return `${a ? `${a.transit.name} ${a.aspect.name} ${a.natal.name}` : "Marte retrógrado"}: aqueça bem e respeite o limite do corpo para evitar excessos.`;
    }
    if (a) {
      return `${a.transit.name} ${a.aspect.name} ${a.natal.name}: energia em alta — bom momento para manter o ritmo.`;
    }
  }

  if (social) {
    const a = findAspect("Vênus", "Lua") ?? astro.aspects[0];
    if (retro.has("Vênus") || (a && involves(a, "Vênus") && isHardAspect(a))) {
      return `${a ? `${a.transit.name} ${a.aspect.name} ${a.natal.name}` : "Vênus retrógrado"}: escute com empatia e evite tirar conclusões precipitadas.`;
    }
    if (a) {
      return `${a.transit.name} ${a.aspect.name} ${a.natal.name}: clima leve e favorável para boas trocas.`;
    }
  }

  if (study) {
    if (retro.has("Mercúrio")) {
      return "Mercúrio retrógrado: ótimo momento para revisar conteúdos antigos e reforçar resumos.";
    }
    const a = findAspect("Mercúrio", "Júpiter") ?? astro.aspects[0];
    if (a) {
      return isHardAspect(a)
        ? `${a.transit.name} ${a.aspect.name} ${a.natal.name}: estude em blocos curtos e longe de distrações.`
        : `${a.transit.name} ${a.aspect.name} ${a.natal.name}: boa fluidez para absorver e conectar ideias.`;
    }
  }

  if (retro.has("Mercúrio")) {
    return "Mercúrio retrógrado: confirme horário e local com antecedência e evite sair em cima da hora.";
  }
  const top = astro.aspects[0];
  if (top) {
    return `${top.transit.name} ${top.aspect.name} ${top.natal.name}: ${aspectTip(top)}`;
  }
  if (astro.phase?.name) {
    return `${astro.phase.name}: ${phaseTip(astro.phase.name)}`;
  }
  return undefined;
}
