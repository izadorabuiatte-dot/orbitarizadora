import { useCallback, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { palette, readableTextColor } from "@/lib/palette";
import { useCardTheme } from "@/components/tools/card-canvas";

/** Wedge colors — one bright palette token per hue, cycled across the wheel segments. */
const WEDGE_COLORS = [
  palette.purple.bright,
  palette.green.bright,
  palette.orange.bright,
  palette.yellow.bright,
  palette.pink.bright,
  palette.cyan.bright,
  palette.red.bright,
  palette.blue.bright,
];

const TURNS = 5;
const DURATION_MS = 4200;

// SVG geometry (viewBox 220×220).
const CX = 110;
const CY = 110;
const R = 104;
const LABEL_R = 66;

/** Point on a circle, `deg` measured clockwise from the top (12 o'clock). */
function pointAt(deg: number, radius: number): [number, number] {
  const a = ((deg - 90) * Math.PI) / 180;
  return [CX + radius * Math.cos(a), CY + radius * Math.sin(a)];
}

export interface SpinWheelProps {
  /** The choices to pick from (author-defined). Needs at least two. */
  options: string[];
  /** Fires with the landed option + its index when the spin settles. */
  onResult?: (option: string, index: number) => void;
  className?: string;
}

/**
 * A "spin to pick a random option" wheel. Picks a random choice from the
 * author-defined `options`, lives on a themed `CardCanvas`, and is drawn as
 * SVG arc wedges colored from the palette.
 *
 * Spins several turns and decelerates onto a random wedge. Honors
 * `prefers-reduced-motion` (jumps straight to the result, no spin).
 */
export function SpinWheel({ options, onResult, className }: SpinWheelProps) {
  const theme = useCardTheme();
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winnerIndex, setWinnerIndex] = useState<number | null>(null);
  const pendingRef = useRef<number | null>(null);

  const n = options.length;
  const seg = n > 0 ? 360 / n : 360;

  const wedges = useMemo(() => {
    const large = seg > 180 ? 1 : 0;
    return options.map((opt, i) => {
      const [x1, y1] = pointAt(i * seg, R);
      const [x2, y2] = pointAt((i + 1) * seg, R);
      const center = i * seg + seg / 2;
      const [lx, ly] = pointAt(center, LABEL_R);
      const color = WEDGE_COLORS[i % WEDGE_COLORS.length];
      const d = `M${CX} ${CY} L${x1.toFixed(2)} ${y1.toFixed(2)} A${R} ${R} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
      return { opt, color, d, lx, ly, center };
    });
  }, [options, seg]);

  const settle = useCallback(() => {
    if (!spinning) return;
    const idx = pendingRef.current;
    setSpinning(false);
    if (idx !== null) {
      setWinnerIndex(idx);
      onResult?.(options[idx], idx);
    }
  }, [spinning, options, onResult]);

  const spin = useCallback(() => {
    if (spinning || n < 2) return;
    const idx = Math.floor(Math.random() * n);
    const center = idx * seg + seg / 2; // clockwise from top
    const targetMod = (360 - center) % 360; // wheel angle that puts that center under the top pointer
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    setWinnerIndex(null);
    if (reduced) {
      setRotation((prev) => prev - (prev % 360) + targetMod);
      setWinnerIndex(idx);
      onResult?.(options[idx], idx);
      return;
    }
    pendingRef.current = idx;
    setSpinning(true);
    setRotation((prev) => {
      const delta = ((targetMod - (prev % 360)) + 360) % 360;
      return prev + TURNS * 360 + delta;
    });
  }, [spinning, n, seg, options, onResult]);

  return (
    <div className={cn("flex flex-col items-center gap-8", className)}>
      <div className="relative aspect-square w-[min(78vw,380px)]">
        {/* Pointer — fixed at the top, points into the wheel */}
        <div
          className="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1/2"
          style={{
            width: 0,
            height: 0,
            borderLeft: "13px solid transparent",
            borderRight: "13px solid transparent",
            borderTop: `22px solid ${theme.textColor}`,
          }}
        />
        {/* The wheel (SVG arcs), rotated on spin */}
        <div
          className="h-full w-full rounded-full ring-8 ring-white/10"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: spinning ? `transform ${DURATION_MS}ms cubic-bezier(0.15,0.85,0.35,1)` : "none",
          }}
          onTransitionEnd={settle}
        >
          <svg viewBox="0 0 220 220" className="h-full w-full">
            {wedges.map((w, i) => (
              <path key={`wedge-${i}`} d={w.d} fill={w.color} stroke="rgba(255,255,255,0.12)" strokeWidth={1} />
            ))}
            {wedges.map((w, i) => (
              <text
                key={`label-${i}`}
                x={w.lx}
                y={w.ly}
                transform={`rotate(${w.center} ${w.lx} ${w.ly})`}
                textAnchor="middle"
                dominantBaseline="middle"
                fill={readableTextColor(w.color)}
                fontSize={11}
                fontWeight={600}
              >
                {w.opt}
              </text>
            ))}
          </svg>
        </div>
        {/* Center hub */}
        <div
          className="absolute left-1/2 top-1/2 z-10 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-lg"
          style={{ backgroundColor: theme.textColor }}
        />
      </div>

      <button
        type="button"
        onClick={spin}
        disabled={spinning || n < 2}
        className="rounded-full px-8 py-3 text-base font-semibold shadow-lg transition-transform hover:scale-[1.03] active:scale-95 disabled:opacity-60"
        style={{ backgroundColor: theme.textColor, color: theme.background }}
      >
        {spinning ? "Spinning…" : "Spin"}
      </button>

      <p aria-live="polite" className="min-h-[1.75rem] text-lg font-medium">
        {winnerIndex !== null && !spinning ? `Landed on: ${options[winnerIndex]}` : " "}
      </p>
    </div>
  );
}
