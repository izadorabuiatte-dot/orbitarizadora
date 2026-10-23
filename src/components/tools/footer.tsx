import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

const LABEL_PRIMARY = "rgba(0,0,0,0.88)";
const LABEL_SECONDARY = "rgba(0,0,0,0.56)";
const LABEL_TERTIARY = "rgba(0,0,0,0.48)";
const SEPARATOR = "#d1d1d6";

export interface FooterProps {
  name: string;
  /** Small logo glyph (~20px). */
  icon?: ReactNode;
  /** Footer nav links — the app supplies its real ones; none are invented. */
  links?: Array<{ label: string; href: string }>;
  /** Copyright year; defaults to none (caller passes the real one). */
  year?: number;
  className?: string;
}

/**
 * Footer — logo + product name, an optional nav row, and an optional copyright
 * line, on a white surface with a hairline top separator. Renders only what's
 * passed in — no placeholder links. Built on the landing tokens
 * (labelPrimary/Secondary/Tertiary, separator #d1d1d6).
 */
export function Footer({ name, icon, links, year, className }: FooterProps) {
  return (
    <footer className={cn("w-full bg-white px-6 py-12", className)} style={{ borderTop: `1px solid ${SEPARATOR}` }}>
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 sm:flex-row sm:justify-between">
        <div className="flex items-center gap-2">
          {icon ? <span className="flex h-5 w-5 items-center justify-center">{icon}</span> : null}
          <span className="text-[15px] font-semibold" style={{ color: LABEL_PRIMARY }}>{name}</span>
        </div>
        {links && links.length > 0 ? (
          <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[15px]">
            {links.map((l) => (
              <a key={l.label} href={l.href} style={{ color: LABEL_SECONDARY }}>
                {l.label}
              </a>
            ))}
          </nav>
        ) : null}
        {year ? <span className="text-[13px]" style={{ color: LABEL_TERTIARY }}>© {year} {name}</span> : null}
      </div>
    </footer>
  );
}
