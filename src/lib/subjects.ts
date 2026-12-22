import {
  IconAtom2,
  IconBarbell,
  IconBell,
  IconBook,
  IconBookmark,
  IconBulb,
  IconCalculator,
  IconCalendar,
  IconCandle,
  IconChartPie,
  IconChecklist,
  IconCode,
  IconCoffee,
  IconComet,
  IconCrystalBall,
  IconCup,
  IconDeviceDesktop,
  IconFeather,
  IconFlag,
  IconFlame,
  IconFlask,
  IconGlobe,
  IconHeadphones,
  IconHeart,
  IconHourglass,
  IconLanguage,
  IconLeaf,
  IconLuggage,
  IconMessageCircle,
  IconMoon,
  IconMusic,
  IconNotebook,
  IconPalette,
  IconPlanet,
  IconPencil,
  IconRun,
  IconSchool,
  IconShoppingCart,
  IconSparkles,
  IconStars,
  IconStethoscope,
  IconSun,
  IconTelescope,
  IconUsers,
  type Icon,
} from "@tabler/icons-react";

import { NotebookIcon } from "@/components/tools/notebook-icon";
import { SocialIcon } from "@/components/tools/social-icon";

export interface Subject {
  icon: Icon;
  /** Soft tinted tile + coloured thin-outline icon, written out in full so Tailwind keeps them. */
  className: string;
}

/** The glyph every exam card carries: a study notebook, whatever the subject. */
export const TEST_SUBJECT: Subject = {
  icon: NotebookIcon,
  className: "bg-purple-500/15 text-purple-400 ring-1 ring-purple-400/20",
};

/** Titles that read as "study notes" (a notebook, a revision, a mock exam). */
const STUDY_NOTEBOOK = /\b(caderno|anatomia|biblioteca|vestibular|simulado|revisão|resumo|matéria)/i;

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
  { match: /\b(café|encontro|passeio|viagem|dentista)/i, icon: IconCup, className: "bg-amber-500/15 text-amber-300 ring-1 ring-amber-300/20" },
  { match: STUDY_NOTEBOOK, icon: TEST_SUBJECT.icon, className: TEST_SUBJECT.className },
];

const FALLBACK: Subject = { icon: IconBook, className: "bg-white/10 text-white/80 ring-1 ring-white/15" };

/** Guesses a block's subject from its title, so cards get a tile without asking for one. */
export function subjectFor(title: string): Subject {
  return SUBJECTS.find((s) => s.match.test(title)) ?? FALLBACK;
}

// ── Personalização de Ícones da Agenda ──────────────────────────────────────

export interface CustomIconDef {
  id: string;
  label: string;
  category: "astral" | "estudos" | "rotina" | "lazer";
  icon: Icon;
  defaultColor?: string;
}

export interface CustomColorDef {
  id: string;
  label: string;
  badgeClass: string;
  previewBg: string;
}

export const CUSTOM_COLORS: CustomColorDef[] = [
  { id: "galaxy", label: "Galáxia", badgeClass: "bg-purple-500/20 text-purple-300 ring-1 ring-purple-400/30", previewBg: "bg-purple-500" },
  { id: "sky", label: "Azul Céu", badgeClass: "bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/30", previewBg: "bg-sky-500" },
  { id: "emerald", label: "Esmeralda", badgeClass: "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30", previewBg: "bg-emerald-500" },
  { id: "amber", label: "Dourado", badgeClass: "bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/30", previewBg: "bg-amber-500" },
  { id: "rose", label: "Rosa Cósmico", badgeClass: "bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/30", previewBg: "bg-rose-500" },
  { id: "indigo", label: "Índigo", badgeClass: "bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-400/30", previewBg: "bg-indigo-500" },
  { id: "cyan", label: "Ciano Estelar", badgeClass: "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/30", previewBg: "bg-cyan-500" },
  { id: "fuchsia", label: "Fúcsia", badgeClass: "bg-fuchsia-500/20 text-fuchsia-300 ring-1 ring-fuchsia-400/30", previewBg: "bg-fuchsia-500" },
  { id: "zinc", label: "Prata Luz", badgeClass: "bg-white/15 text-white ring-1 ring-white/25", previewBg: "bg-zinc-300" },
];

export const CUSTOM_ICONS: CustomIconDef[] = [
  // Astral & Místico
  { id: "moon", label: "Lua", category: "astral", icon: IconMoon, defaultColor: "indigo" },
  { id: "sun", label: "Sol", category: "astral", icon: IconSun, defaultColor: "amber" },
  { id: "stars", label: "Estrelas", category: "astral", icon: IconStars, defaultColor: "galaxy" },
  { id: "sparkles", label: "Brilho", category: "astral", icon: IconSparkles, defaultColor: "galaxy" },
  { id: "planet", label: "Planeta", category: "astral", icon: IconPlanet, defaultColor: "sky" },
  { id: "comet", label: "Cometa", category: "astral", icon: IconComet, defaultColor: "cyan" },
  { id: "crystal-ball", label: "Cristal", category: "astral", icon: IconCrystalBall, defaultColor: "galaxy" },
  { id: "candle", label: "Vela", category: "astral", icon: IconCandle, defaultColor: "amber" },
  { id: "telescope", label: "Telescópio", category: "astral", icon: IconTelescope, defaultColor: "indigo" },

  // Estudos & Foco
  { id: "book", label: "Livro", category: "estudos", icon: IconBook, defaultColor: "sky" },
  { id: "notebook", label: "Caderno", category: "estudos", icon: IconNotebook, defaultColor: "galaxy" },
  { id: "school", label: "Aulas", category: "estudos", icon: IconSchool, defaultColor: "indigo" },
  { id: "pencil", label: "Escrita", category: "estudos", icon: IconPencil, defaultColor: "rose" },
  { id: "calculator", label: "Cálculo", category: "estudos", icon: IconCalculator, defaultColor: "amber" },
  { id: "atom", label: "Física", category: "estudos", icon: IconAtom2, defaultColor: "cyan" },
  { id: "flask", label: "Química", category: "estudos", icon: IconFlask, defaultColor: "fuchsia" },
  { id: "leaf", label: "Biologia", category: "estudos", icon: IconLeaf, defaultColor: "emerald" },
  { id: "hourglass", label: "História", category: "estudos", icon: IconHourglass, defaultColor: "amber" },
  { id: "globe", label: "Geografia", category: "estudos", icon: IconGlobe, defaultColor: "sky" },
  { id: "language", label: "Idiomas", category: "estudos", icon: IconLanguage, defaultColor: "emerald" },
  { id: "code", label: "Programação", category: "estudos", icon: IconCode, defaultColor: "zinc" },
  { id: "desktop", label: "Computador", category: "estudos", icon: IconDeviceDesktop, defaultColor: "zinc" },
  { id: "chart", label: "Economia", category: "estudos", icon: IconChartPie, defaultColor: "emerald" },
  { id: "flag", label: "Prova / Meta", category: "estudos", icon: IconFlag, defaultColor: "amber" },
  { id: "bookmark", label: "Marcador", category: "estudos", icon: IconBookmark, defaultColor: "rose" },

  // Rotina & Saúde
  { id: "heart", label: "Saúde", category: "rotina", icon: IconHeart, defaultColor: "rose" },
  { id: "stethoscope", label: "Consulta", category: "rotina", icon: IconStethoscope, defaultColor: "rose" },
  { id: "barbell", label: "Treino", category: "rotina", icon: IconBarbell, defaultColor: "cyan" },
  { id: "run", label: "Exercício", category: "rotina", icon: IconRun, defaultColor: "emerald" },
  { id: "checklist", label: "Tarefas", category: "rotina", icon: IconChecklist, defaultColor: "sky" },
  { id: "calendar", label: "Data Importante", category: "rotina", icon: IconCalendar, defaultColor: "indigo" },
  { id: "bell", label: "Lembrete", category: "rotina", icon: IconBell, defaultColor: "amber" },
  { id: "cart", label: "Compras", category: "rotina", icon: IconShoppingCart, defaultColor: "emerald" },

  // Lazer & Vida
  { id: "coffee", label: "Café", category: "lazer", icon: IconCoffee, defaultColor: "amber" },
  { id: "cup", label: "Pausa", category: "lazer", icon: IconCup, defaultColor: "amber" },
  { id: "music", label: "Música", category: "lazer", icon: IconMusic, defaultColor: "indigo" },
  { id: "headphones", label: "Áudio", category: "lazer", icon: IconHeadphones, defaultColor: "fuchsia" },
  { id: "palette", label: "Arte", category: "lazer", icon: IconPalette, defaultColor: "fuchsia" },
  { id: "users", label: "Social", category: "lazer", icon: IconUsers, defaultColor: "rose" },
  { id: "luggage", label: "Viagem", category: "lazer", icon: IconLuggage, defaultColor: "sky" },
  { id: "flame", label: "Foco Total", category: "lazer", icon: IconFlame, defaultColor: "amber" },
];

export function getCustomIcon(id?: string): CustomIconDef | undefined {
  if (!id) return undefined;
  return CUSTOM_ICONS.find((i) => i.id === id);
}

export function getCustomColor(id?: string): CustomColorDef | undefined {
  if (!id) return undefined;
  return CUSTOM_COLORS.find((c) => c.id === id);
}

export function getEventSubject(event: {
  title: string;
  isTest?: boolean;
  customIcon?: string;
  customColor?: string;
}): Subject {
  const chosenIcon = getCustomIcon(event.customIcon);
  const chosenColor = getCustomColor(event.customColor);

  if (chosenIcon) {
    const defaultColorDef = chosenIcon.defaultColor ? getCustomColor(chosenIcon.defaultColor) : undefined;
    const badgeClass = chosenColor?.badgeClass ?? defaultColorDef?.badgeClass ?? "bg-purple-500/20 text-purple-300 ring-1 ring-purple-400/30";
    return {
      icon: chosenIcon.icon,
      className: badgeClass,
    };
  }

  // Se não tem ícone customizado, usa a regra padrão de títulos
  const base = event.isTest ? TEST_SUBJECT : subjectFor(event.title);
  if (chosenColor) {
    return {
      icon: base.icon,
      className: chosenColor.badgeClass,
    };
  }
  return base;
}
