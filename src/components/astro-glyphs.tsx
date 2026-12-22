import { cn } from "@/lib/utils";

type PlanetKey =
  | "sol"
  | "lua"
  | "mercúrio"
  | "vênus"
  | "marte"
  | "júpiter"
  | "saturno"
  | "urano"
  | "netuno"
  | "plutão"
  | "nodo norte"
  | "ac"
  | "mc";

type AspectKey = "conjunção" | "sextil" | "quadratura" | "trígono" | "oposição";

const PLANET_ALIASES: Record<string, PlanetKey> = {
  sol: "sol",
  "☉": "sol",
  lua: "lua",
  "☽": "lua",
  mercúrio: "mercúrio",
  "☿": "mercúrio",
  vênus: "vênus",
  "♀": "vênus",
  marte: "marte",
  "♂": "marte",
  júpiter: "júpiter",
  "♃": "júpiter",
  saturno: "saturno",
  "♄": "saturno",
  urano: "urano",
  "♅": "urano",
  netuno: "netuno",
  "♆": "netuno",
  plutão: "plutão",
  "♇": "plutão",
  "nodo norte": "nodo norte",
  nodo: "nodo norte",
  "☊": "nodo norte",
  ac: "ac",
  ascendente: "ac",
  mc: "mc",
  "meio do céu": "mc",
};

const ASPECT_ALIASES: Record<string, AspectKey> = {
  conjunção: "conjunção",
  "☌": "conjunção",
  sextil: "sextil",
  "⚹": "sextil",
  quadratura: "quadratura",
  "□": "quadratura",
  trígono: "trígono",
  "△": "trígono",
  oposição: "oposição",
  "☍": "oposição",
};

const PLANET_RE = /\b(Sol|Lua|Mercúrio|Vênus|Marte|Júpiter|Saturno|Urano|Netuno|Plutão|Nodo Norte)\b/i;

export function planetKeyFromText(text: string): PlanetKey | null {
  const m = text.match(PLANET_RE);
  return m ? (PLANET_ALIASES[m[1].toLowerCase()] ?? null) : null;
}

export function PlanetGlyphShapes({ planet }: { planet?: string | null }) {
  const key = planet ? (PLANET_ALIASES[planet.trim().toLowerCase()] ?? null) : null;
  switch (key) {
    case "sol":
      return (
        <>
          <circle cx="8" cy="8" r="4.8" />
          <circle cx="8" cy="8" r="0.9" fill="currentColor" stroke="none" />
        </>
      );
    case "lua":
      return <path d="M10.8 3.3a5 5 0 1 0 0 9.4 4.1 4.1 0 1 1 0-9.4Z" />;
    case "mercúrio":
      return (
        <>
          <path d="M5.6 2.5a2.4 2.4 0 0 0 4.8 0" />
          <circle cx="8" cy="7.3" r="2.6" />
          <path d="M8 9.9v3.6M6 11.9h4" />
        </>
      );
    case "vênus":
      return (
        <>
          <circle cx="8" cy="6" r="3.1" />
          <path d="M8 9.1v4.4M5.8 11.7h4.4" />
        </>
      );
    case "marte":
      return (
        <>
          <circle cx="6.6" cy="9.4" r="3.1" />
          <path d="M8.8 7.2L12.8 3.2M9.8 3.2h3v3" />
        </>
      );
    case "júpiter":
      return <path d="M4.6 5.2c0-1.7 1.5-2.6 2.9-2 1.1.5 1.3 2 .2 3.2L4.6 10.2h6.8M9.8 3v10" />;
    case "saturno":
      return <path d="M5.5 2.7v10.2M3.8 4.8h3.4M5.5 8.4c1.2-1.4 3.9-1.4 4.2.7.2 1.5-.7 2.6.5 3.3.6.4 1.4.2 1.8-.3" />;
    case "urano":
      return (
        <>
          <path d="M4.6 3.2v5.4M11.4 3.2v5.4M4.6 5.9h6.8M8 3.2v6.1" />
          <circle cx="8" cy="11.5" r="2.1" />
        </>
      );
    case "netuno":
      return <path d="M4.5 4.4c0 2.9 1.5 4.4 3.5 4.4s3.5-1.5 3.5-4.4M8 3v10M5.8 11h4.4" />;
    case "plutão":
      return (
        <>
          <circle cx="8" cy="5.2" r="2.1" />
          <path d="M4.6 6a3.4 3.4 0 0 0 6.8 0M8 9.4v3.8M6 11.4h4" />
        </>
      );
    case "nodo norte":
      return (
        <>
          <path d="M5.4 10.6a4 4 0 1 1 5.2 0" />
          <circle cx="4.5" cy="11.6" r="1.65" />
          <circle cx="11.5" cy="11.6" r="1.65" />
        </>
      );
    case "ac":
      return (
        <text x="8" y="10.8" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8.5" fontWeight="700">
          AC
        </text>
      );
    case "mc":
      return (
        <text x="8" y="10.8" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8.5" fontWeight="700">
          MC
        </text>
      );
    default:
      return <path d="M8 2.4l1.2 4.4L13.6 8l-4.4 1.2L8 13.6l-1.2-4.4L2.4 8l4.4-1.2Z" />;
  }
}

export function PlanetGlyph({
  planet,
  className,
}: {
  planet?: string | null;
  className?: string;
}) {
  const key = planet ? (PLANET_ALIASES[planet.trim().toLowerCase()] ?? null) : null;
  if (key === "ac" || key === "mc") {
    return (
      <span
        aria-hidden
        className={cn(
          "inline-flex items-center justify-center text-[10px] font-semibold tracking-tight leading-none align-middle",
          className,
        )}
      >
        {key.toUpperCase()}
      </span>
    );
  }
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.35}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cn("inline-block size-3.5 shrink-0 align-middle", className)}
    >
      <PlanetGlyphShapes planet={planet} />
    </svg>
  );
}

export function AspectGlyphShapes({ aspect }: { aspect?: string | null }) {
  const key = aspect ? (ASPECT_ALIASES[aspect.trim().toLowerCase()] ?? null) : null;
  switch (key) {
    case "conjunção":
      return (
        <>
          <circle cx="6.2" cy="9.8" r="2.8" />
          <path d="M8.2 7.8l4.6-4.6" />
        </>
      );
    case "sextil":
      return <path d="M8 3v10M3.7 5.5l8.6 5M12.3 5.5l-8.6 5" />;
    case "quadratura":
      return <rect x="3.5" y="3.5" width="9" height="9" rx="0.8" />;
    case "trígono":
      return <path d="M8 3.2L13 12.2H3Z" />;
    case "oposição":
      return (
        <>
          <circle cx="4.8" cy="11.2" r="2.3" />
          <circle cx="11.2" cy="4.8" r="2.3" />
          <path d="M6.4 9.6l3.2-3.2" />
        </>
      );
    default:
      return null;
  }
}

export function AspectGlyph({
  aspect,
  className,
}: {
  aspect?: string | null;
  className?: string;
}) {
  const key = aspect ? (ASPECT_ALIASES[aspect.trim().toLowerCase()] ?? null) : null;
  if (!key) return null;
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.35}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cn("inline-block size-3.5 shrink-0 align-middle", className)}
    >
      <AspectGlyphShapes aspect={aspect} />
    </svg>
  );
}

export type ZodiacKey =
  | "áries"
  | "touro"
  | "gêmeos"
  | "câncer"
  | "leão"
  | "virgem"
  | "libra"
  | "escorpião"
  | "sagitário"
  | "capricórnio"
  | "aquário"
  | "peixes";

const ZODIAC_ALIASES: Record<string, ZodiacKey> = {
  áries: "áries",
  aries: "áries",
  touro: "touro",
  gêmeos: "gêmeos",
  gemeos: "gêmeos",
  câncer: "câncer",
  cancer: "câncer",
  leão: "leão",
  leao: "leão",
  virgem: "virgem",
  libra: "libra",
  escorpião: "escorpião",
  escorpiao: "escorpião",
  sagitário: "sagitário",
  sagitario: "sagitário",
  capricórnio: "capricórnio",
  capricornio: "capricórnio",
  aquário: "aquário",
  aquario: "aquário",
  peixes: "peixes",
};

/** Renders the inner SVG paths/shapes for a 16x16 zodiac glyph so it can sit inside <g> or standalone <svg>. */
export function ZodiacGlyphShapes({ sign }: { sign?: string | null }) {
  const key = sign ? (ZODIAC_ALIASES[sign.trim().toLowerCase()] ?? null) : null;
  switch (key) {
    case "áries":
      return (
        <>
          <path d="M8 13V6.8C8 4.4 6 3.2 4.3 4.1 3 4.8 3 6.6 4.4 7" />
          <path d="M8 6.8C8 4.4 10 3.2 11.7 4.1 13 4.8 13 6.6 11.6 7" />
        </>
      );
    case "touro":
      return (
        <>
          <circle cx="8" cy="9.7" r="3" />
          <path d="M4.3 4.1C5 6 6.4 6.7 8 6.7c1.6 0 3-.7 3.7-2.6" />
        </>
      );
    case "gêmeos":
      return (
        <>
          <path d="M4.2 3.8c2.4 1 5.2 1 7.6 0" />
          <path d="M4.2 12.2c2.4-1 5.2-1 7.6 0" />
          <path d="M6.2 4.5v7M9.8 4.5v7" />
        </>
      );
    case "câncer":
      return (
        <>
          <circle cx="5.1" cy="6.2" r="1.8" />
          <path d="M5.5 4.5c2.7-.5 5.2.3 7 1.9" />
          <circle cx="10.9" cy="9.8" r="1.8" />
          <path d="M10.5 11.5c-2.7.5-5.2-.3-7-1.9" />
        </>
      );
    case "leão":
      return (
        <>
          <circle cx="5.2" cy="9.8" r="2" />
          <path d="M6.7 8.4C7.2 5.4 9 3.6 10.7 4.2c1.4.5 1.7 2.4.7 4.7-.7 1.6-.6 3 .5 3.3.7.2 1.3-.2 1.6-.8" />
        </>
      );
    case "virgem":
      return (
        <>
          <path d="M3.4 4.2v7.6M3.4 5.7c1-1.6 2.7-1.6 2.9 0v6.1M6.3 5.7c1-1.6 2.7-1.6 2.9 0v6.1" />
          <path d="M9.2 6.6c1.2-1.3 2.9-1.2 3 .6 0 1.9-1.5 4.2-3.4 5.3M9.4 9.1c1 .9 2.4 2.1 3.5 3.4" />
        </>
      );
    case "libra":
      return (
        <>
          <path d="M3.2 11.8h9.6" />
          <path d="M3.2 9.4h2.5a2.4 2.4 0 1 1 4.6 0h2.5" />
        </>
      );
    case "escorpião":
      return (
        <>
          <path d="M3.3 4.2v7.3M3.3 5.7c1-1.6 2.6-1.6 2.8 0v5.8M6.1 5.7c1-1.6 2.6-1.6 2.8 0v4.8c0 1.4.8 2 2 1.8l2-1.2" />
          <path d="M11.3 10.1l1.7 1-.4 1.8" />
        </>
      );
    case "sagitário":
      return (
        <>
          <path d="M3.8 12.2L12.2 3.8M8.3 3.8h3.9v3.9M5 8.1l2.9 2.9" />
        </>
      );
    case "capricórnio":
      return (
        <>
          <path d="M3.6 4.2l1.8 6.4 2.1-5.8c.4-1 1.7-1 2 .1l.7 4.8" />
          <circle cx="11.2" cy="10.2" r="2" />
          <path d="M12.9 11.1c-.4 1.4-1.6 2-2.9 1.7" />
        </>
      );
    case "aquário":
      return (
        <>
          <path d="M3.2 6.5l1.9-2 1.9 2 1.9-2 1.9 2 2-2" />
          <path d="M3.2 10.8l1.9-2 1.9 2 1.9-2 1.9 2 2-2" />
        </>
      );
    case "peixes":
      return (
        <>
          <path d="M4.6 3.5c2 2.4 2 6.6 0 9M11.4 3.5c-2 2.4-2 6.6 0 9M3.5 8h9" />
        </>
      );
    default:
      return null;
  }
}

export function ZodiacGlyph({
  sign,
  className,
}: {
  sign?: string | null;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.35}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cn("inline-block size-3.5 shrink-0 align-middle", className)}
    >
      <ZodiacGlyphShapes sign={sign} />
    </svg>
  );
}
