import {
  IconAtom2,
  IconBarbell,
  IconBook,
  IconBulb,
  IconCalculator,
  IconChartPie,
  IconCup,
  IconDeviceDesktop,
  IconFeather,
  IconFlask,
  IconGlobe,
  IconHeadphones,
  IconHeart,
  IconHourglass,
  IconLeaf,
  IconMessageCircle,
  IconPalette,
  IconShoppingCart,
  type Icon,
} from "@tabler/icons-react";

import { NotebookIcon } from "@/components/tools/notebook-icon";
import { SocialIcon } from "@/components/tools/social-icon";

export interface Subject {
  icon: Icon;
  /** Soft tinted tile + coloured thin-outline icon, written out in full so Tailwind keeps them. */
  className: string;
}

/**
 * Titles that read as "study notes" (a notebook, a revision, a mock exam).
 * Shared by the subject lookup below and by `EventTile`, so a test with one of
 * these titles carries the notebook glyph instead of the plain calendar page.
 */
const STUDY_NOTEBOOK = /\b(caderno|anatomia|biblioteca|vestibular|simulado|revisão|resumo|matéria)/i;

export const isStudyNotebook = (title: string) => STUDY_NOTEBOOK.test(title);

const SUBJECTS: Array<{ match: RegExp } & Subject> = [
  { match: /\bbio/i, icon: IconLeaf, className: "bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-400/20" },
  { match: /\b(chem|quím)/i, icon: IconFlask, className: "bg-violet-500/15 text-violet-400 ring-1 ring-violet-400/20" },
  { match: /\b(physics|física)/i, icon: IconAtom2, className: "bg-sky-500/15 text-sky-400 ring-1 ring-sky-400/20" },
  { match: /\b(matem|math|algebra|calculus|geometry|statistics)/i, icon: IconCalculator, className: "bg-orange-500/15 text-orange-400 ring-1 ring-orange-400/20" },
  { match: /\b(history|históri)/i, icon: IconHourglass, className: "bg-amber-500/15 text-amber-400 ring-1 ring-amber-400/20" },
  { match: /\b(portugu|redação|english|essay|literature|poem|poetry|writing)/i, icon: IconFeather, className: "bg-rose-500/15 text-rose-400 ring-1 ring-rose-400/20" },
  { match: /\b(french|spanish|german|italian|latin|chinese|japanese|language)/i, icon: IconMessageCircle, className: "bg-blue-500/15 text-blue-400 ring-1 ring-blue-400/20" },
  { match: /\bgeograph/i, icon: IconGlobe, className: "bg-teal-500/15 text-teal-400 ring-1 ring-teal-400/20" },
  { match: /\b(computer|coding|programming|python|javascript)/i, icon: IconDeviceDesktop, className: "bg-zinc-400/15 text-zinc-300 ring-1 ring-zinc-300/20" },
  { match: /\b(econ|business|accounting|apresenta|reunião|estágio)/i, icon: IconChartPie, className: "bg-lime-500/15 text-lime-400 ring-1 ring-lime-400/20" },
  { match: /\b(psych|lembrete)/i, icon: IconBulb, className: "bg-yellow-500/15 text-yellow-400 ring-1 ring-yellow-400/20" },
  { match: /\b(anatomy|medicine|nursing|health|cirurg|consulta|médic|exame)/i, icon: IconHeart, className: "bg-red-500/15 text-red-400 ring-1 ring-red-400/20" },
  { match: /\b(art|drawing|design)\b/i, icon: IconPalette, className: "bg-fuchsia-500/15 text-fuchsia-400 ring-1 ring-fuchsia-400/20" },
  { match: /\b(jantar|jantares|aniversário|conversa|festa|amigos|social|rolê|papo|happy hour)/i, icon: SocialIcon, className: "bg-pink-500/15 text-pink-300 ring-1 ring-pink-400/20" },
  { match: /\b(music|show|concerto|festival)/i, icon: IconHeadphones, className: "bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-400/20" },
  { match: /\b(yoga|academia|treino|corrida|exercício|pilates)/i, icon: IconBarbell, className: "bg-cyan-500/15 text-cyan-400 ring-1 ring-cyan-400/20" },
  { match: /\b(mercado|compras|supermercado)/i, icon: IconShoppingCart, className: "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/20" },
  { match: /\b(café|encontro|passeio|viagem|dentista)/i, icon: IconCup, className: "bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/20" },
  { match: STUDY_NOTEBOOK, icon: NotebookIcon, className: "bg-purple-500/15 text-purple-400 ring-1 ring-purple-400/20" },
];

const FALLBACK: Subject = { icon: IconBook, className: "bg-white/10 text-white/80 ring-1 ring-white/15" };

/** Guesses a block's subject from its title, so cards get a tile without asking for one. */
export function subjectFor(title: string): Subject {
  return SUBJECTS.find((s) => s.match.test(title)) ?? FALLBACK;
}
