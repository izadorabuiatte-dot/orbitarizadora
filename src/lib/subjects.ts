import {
  IconAtom2Filled,
  IconBookFilled,
  IconBulbFilled,
  IconCalculatorFilled,
  IconChartPieFilled,
  IconDeviceDesktopFilled,
  IconFeatherFilled,
  IconFlaskFilled,
  IconGlobeFilled,
  IconHeadphonesFilled,
  IconHeartFilled,
  IconHourglassFilled,
  IconLeafFilled,
  IconMessageCircleFilled,
  IconPaletteFilled,
  type Icon,
} from "@tabler/icons-react";

export interface Subject {
  icon: Icon;
  /** Solid tile colour + white or black icon, written out in full so Tailwind keeps them. */
  className: string;
}

const SUBJECTS: Array<{ match: RegExp } & Subject> = [
  { match: /\bbio/i, icon: IconLeafFilled, className: "bg-green-600 text-white" },
  { match: /\b(chem|quím)/i, icon: IconFlaskFilled, className: "bg-violet-600 text-white" },
  { match: /\b(physics|física)/i, icon: IconAtom2Filled, className: "bg-sky-600 text-white" },
  { match: /\b(matem|math|algebra|calculus|geometry|statistics)/i, icon: IconCalculatorFilled, className: "bg-orange-500 text-white" },
  { match: /\b(history|históri)/i, icon: IconHourglassFilled, className: "bg-amber-400 text-black" },
  { match: /\b(portugu|redação|english|essay|literature|poem|poetry|writing)/i, icon: IconFeatherFilled, className: "bg-rose-600 text-white" },
  { match: /\b(french|spanish|german|italian|latin|chinese|japanese|language)/i, icon: IconMessageCircleFilled, className: "bg-blue-600 text-white" },
  { match: /\bgeograph/i, icon: IconGlobeFilled, className: "bg-teal-600 text-white" },
  { match: /\b(computer|coding|programming|python|javascript)/i, icon: IconDeviceDesktopFilled, className: "bg-zinc-800 text-white" },
  { match: /\b(econ|business|accounting|apresenta|reunião|estágio)/i, icon: IconChartPieFilled, className: "bg-lime-400 text-black" },
  { match: /\b(psych|lembrete)/i, icon: IconBulbFilled, className: "bg-yellow-300 text-black" },
  { match: /\b(anatomy|medicine|nursing|health|cirurg|consulta|médic|exame)/i, icon: IconHeartFilled, className: "bg-red-600 text-white" },
  { match: /\b(art|drawing|design)\b/i, icon: IconPaletteFilled, className: "bg-fuchsia-600 text-white" },
  { match: /\b(music|show|aniversário|jantar)/i, icon: IconHeadphonesFilled, className: "bg-indigo-600 text-white" },
];

const FALLBACK: Subject = { icon: IconBookFilled, className: "bg-black text-white" };

/** Guesses a block's subject from its title, so cards get a tile without asking for one. */
export function subjectFor(title: string): Subject {
  return SUBJECTS.find((s) => s.match.test(title)) ?? FALLBACK;
}
