import type { Aspect } from "@/lib/astro";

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
