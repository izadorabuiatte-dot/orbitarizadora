import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { cn } from "@/lib/utils";
import { useCardTheme } from "@/components/tools/card-canvas";

/**
 * Sliding scale — two opposing poles with a learner placing themselves on the
 * scale, over a density "lens" of where everyone placed themselves.
 *
 * The lens is a 1-D Gaussian kernel-density estimate rendered as two mirrored,
 * filled SVG polylines (a vesica) inside `viewBox="0 -1 1 2"` with
 * `preserveAspectRatio="none"` so it stretches to the wide-short box and hugs
 * the line. The ends taper to points via a ramp, and it fills `currentColor` at
 * 0.08 opacity. Built from a Gaussian (kernel, KDE, user-blend,
 * taper). Client-only: `responses` are seeded demo data by default.
 */

const SAMPLES = 1000;
const BANDWIDTH = 0.02;
const NORM = 1 / Math.sqrt(2 * Math.PI);

/** Standard-normal PDF — the KDE kernel. */
const kernel = (x: number): number => Math.exp(-(x * x) / 2) * NORM;

/** 1-D kernel density estimate over normalized positions (0..1). */
function kde(samples: number, positions: number[]): number[] {
  const n = positions.length;
  if (n === 0) return new Array(samples).fill(0);
  const scale = 1 / (n * BANDWIDTH);
  const out: number[] = [];
  for (let k = 0; k < samples; k++) {
    const o = k / samples;
    let s = 0;
    for (const p of positions) s += kernel((o - p) / BANDWIDTH);
    out.push(s * scale);
  }
  return out;
}

/** Blend the current user's own position into the density. */
function blendUser(density: number[], count: number, userPos: number): number[] {
  const len = density.length;
  const o = 1 / ((count + 1) * BANDWIDTH);
  return density.map((d, i) => {
    const s = i / len;
    return (d * count * BANDWIDTH + kernel((s - userPos) / BANDWIDTH)) * o;
  });
}

/** End taper ramp: 0 → 1 as n grows, so the lens tapers to a point at each end. */
const taper = (n: number): number => 1 - Math.exp(-(n / 10));

const DEMO_RESPONSES = [
  5, 12, 13, 14, 15, 15, 16, 28, 29, 30, 30, 31, 31, 32, 32, 33, 33, 34, 34, 35,
  35, 36, 37, 38, 40, 54, 55, 56, 57, 63, 64, 65, 66, 67, 78, 79, 80, 81, 82, 83, 92, 96,
];

export interface SlidingScaleProps {
  leftLabel: string;
  rightLabel: string;
  /** Placements to visualize as the density lens (0..100). Defaults to seeded demo data. */
  responses?: number[];
  /** The learner's own placement (0..100). */
  defaultValue?: number;
  onChange?: (value: number) => void;
  className?: string;
}

export function SlidingScale({
  leftLabel,
  rightLabel,
  responses = DEMO_RESPONSES,
  defaultValue = 50,
  onChange,
  className,
}: SlidingScaleProps) {
  const theme = useCardTheme();
  const [userPos, setUserPos] = useState(defaultValue);
  const [dragging, setDragging] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);

  // KDE over the other responses — computed once (not per drag frame).
  const others = useMemo(() => responses.map((r) => r / 100), [responses]);
  const baseDensity = useMemo(() => kde(SAMPLES, others), [others]);

  // polyline points: blend user → pad → taper ends → normalize → "x,y" pairs
  const points = useMemo(() => {
    const e = [0, ...blendUser(baseDensity, others.length, userPos / 100), 0];
    const t = Math.min(50, e.length);
    for (let n = 0; n < t; n++) {
      const q = taper(n);
      e[n] *= q;
      e[e.length - 1 - n] *= q;
    }
    const last = e.length - 1;
    const max = Math.max(...e);
    if (max === 0 || last === 0) return "0,0";
    return e.map((v, i) => `${(i / last).toFixed(3)},${(v / max).toFixed(3)}`).join(",");
  }, [baseDensity, others.length, userPos]);

  const posFromClientX = useCallback((clientX: number): number => {
    const track = trackRef.current;
    if (!track) return userPos;
    const rect = track.getBoundingClientRect();
    return Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
  }, [userPos]);

  const commit = useCallback((next: number) => {
    setUserPos(next);
    onChange?.(next);
  }, [onChange]);

  const onPointerDown = useCallback((e: ReactPointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    commit(posFromClientX(e.clientX));
  }, [commit, posFromClientX]);

  const onPointerMove = useCallback((e: ReactPointerEvent) => {
    if (dragging) commit(posFromClientX(e.clientX));
  }, [dragging, commit, posFromClientX]);

  const onPointerUp = useCallback((e: ReactPointerEvent) => {
    e.currentTarget.releasePointerCapture(e.pointerId);
    setDragging(false);
  }, []);

  const nudge = useCallback((delta: number) => {
    setUserPos((prev) => {
      const next = Math.max(0, Math.min(100, Math.round(prev + delta)));
      onChange?.(next);
      return next;
    });
  }, [onChange]);

  const onKeyDown = useCallback((e: ReactKeyboardEvent) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); nudge(-2); }
    if (e.key === "ArrowRight") { e.preventDefault(); nudge(2); }
  }, [nudge]);

  return (
    <div className={cn("w-full max-w-3xl", className)}>
      <div className="mb-3 flex items-end justify-between gap-6">
        <span className="text-lg font-semibold">{leftLabel}</span>
        <span className="text-right text-lg font-semibold">{rightLabel}</span>
      </div>

      {/* wide, short strip — density lens behind, track + dots + thumb on the centerline */}
      <div className="relative h-56 w-full">
        {/* the KDE lens (two mirrored filled polylines) */}
        <div className="absolute inset-0" style={{ color: theme.textColor }} aria-hidden>
          <svg
            viewBox="0 -1 1 2"
            preserveAspectRatio="none"
            style={{ display: "block", width: "100%", height: "100%" }}
          >
            <polyline points={points} stroke="none" fill="currentColor" opacity={0.08} />
            <polyline points={points} transform="scale(1 -1)" stroke="none" fill="currentColor" opacity={0.08} />
          </svg>
        </div>

        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(userPos)}
          aria-label={`Place yourself between ${leftLabel} and ${rightLabel}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onKeyDown={onKeyDown}
          className="absolute inset-x-0 top-1/2 h-10 -translate-y-1/2 cursor-pointer touch-none outline-none"
        >
          <div
            className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full"
            style={{ backgroundColor: `color-mix(in srgb, ${theme.textColor} 10%, transparent)` }}
          />
          {responses.map((p, i) => (
            <div
              key={`dot-${i}`}
              className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{ left: `${p}%`, backgroundColor: `color-mix(in srgb, ${theme.textColor} 55%, transparent)` }}
            />
          ))}
          <div
            className={cn(
              "absolute top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform",
              dragging && "scale-110",
            )}
            style={{
              left: `${userPos}%`,
              backgroundColor: theme.textColor,
              border: "4px solid #ffffff",
              boxShadow: "0px 8px 16px 0px rgba(0,0,0,0.08)",
            }}
          />
        </div>
      </div>

      <div className="mt-8 flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => nudge(-2)}
          aria-label={`Move toward ${leftLabel}`}
          className="flex h-9 w-9 items-center justify-center rounded-full text-lg"
          style={{ backgroundColor: `color-mix(in srgb, ${theme.textColor} 6%, transparent)` }}
        >
          ←
        </button>
        <button
          type="button"
          onClick={() => nudge(2)}
          aria-label={`Move toward ${rightLabel}`}
          className="flex h-9 w-9 items-center justify-center rounded-full text-lg"
          style={{ backgroundColor: `color-mix(in srgb, ${theme.textColor} 6%, transparent)` }}
        >
          →
        </button>
      </div>
    </div>
  );
}
