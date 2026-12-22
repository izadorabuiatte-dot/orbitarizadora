import { IconBook } from "@tabler/icons-react";
import { cn } from "@/lib/utils";

/** Glowing sky-blue open book glyph matching the agenda's EventTile icon aesthetic. */
export function GlowingBookIcon({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-md bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/35 shadow-[0_0_14px_-1px_currentColor]",
        className,
      )}
    >
      <IconBook className="size-3.5 drop-shadow-[0_0_5px_currentColor]" stroke={1.75} />
    </span>
  );
}
