import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";

const KEY = "astraplan:constellations";
const EVENT = "astraplan:constellations-change";

const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};

const getSnapshot = () => localStorage.getItem(KEY) !== "off";

export function useConstellations() {
  const lines = useSyncExternalStore(subscribe, getSnapshot, () => true);

  const setLines = useCallback((next: boolean | ((prev: boolean) => boolean)) => {
    const value = typeof next === "function" ? next(getSnapshot()) : next;
    localStorage.setItem(KEY, value ? "on" : "off");
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return [lines, setLines] as const;
}

type Star = { x: number; y: number; vx: number; vy: number; r: number; o: number; t: number };

/**
 * Gravity Stars background (inspired by Smooth UI): drifting, twinkling stars
 * pulled toward the pointer, with optional constellation lines between close
 * stars.
 */
export function GravityStars() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [lines] = useConstellations();
  const linesRef = useRef(lines);

  useEffect(() => {
    linesRef.current = lines;
  }, [lines]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, raf = 0;
    let stars: Star[] = [];
    const mouse = { x: -9999, y: -9999 };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(160, (w * h) / 9000));
      stars = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.2, vy: (Math.random() - 0.5) * 0.2,
        r: Math.random() * 1.4 + 0.4, o: Math.random() * 0.6 + 0.3, t: Math.random() * Math.PI * 2,
      }));
    };
    const move = (e: PointerEvent) => { mouse.x = e.clientX; mouse.y = e.clientY; };
    const leave = () => { mouse.x = -9999; mouse.y = -9999; };

    const frame = () => {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        const dx = mouse.x - s.x, dy = mouse.y - s.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 200 * 200 && d2 > 1) {
          const f = 0.02 / Math.sqrt(d2) * 4;
          s.vx += dx * f * 0.05; s.vy += dy * f * 0.05;
        }
        s.vx *= 0.98; s.vy *= 0.98;
        s.vx += (Math.random() - 0.5) * 0.01; s.vy += (Math.random() - 0.5) * 0.01;
        s.x += s.vx; s.y += s.vy; s.t += 0.03;
        if (s.x < 0) s.x += w; if (s.x > w) s.x -= w;
        if (s.y < 0) s.y += h; if (s.y > h) s.y -= h;
      }
      if (linesRef.current) {
        ctx.lineWidth = 0.6;
        for (let i = 0; i < stars.length; i++) for (let j = i + 1; j < stars.length; j++) {
          const a = stars[i], b = stars[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 110) {
            ctx.strokeStyle = `rgba(200,180,255,${(1 - d / 110) * 0.35})`;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      for (const s of stars) {
        ctx.fillStyle = `rgba(255,255,255,${s.o * (0.6 + 0.4 * Math.sin(s.t))})`;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      }
      if (!reduce) raf = requestAnimationFrame(frame);
    };

    resize(); frame();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <img
          src="/assets/aistudio/pixnio-1920x1080_a10a776b.jpg"
          alt=""
          className="h-full w-full scale-105 object-cover opacity-30 blur-[12px]"
        />
      </div>
      <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[1]" />
    </>
  );
}

export function ConstellationIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      <path d="M5 18L9 11L14 14L19 6" />
      <path d="M9 11L6 5" />
      <circle cx="5" cy="18" r="1.35" fill="currentColor" stroke="none" />
      <circle cx="9" cy="11" r="1.45" fill="currentColor" stroke="none" />
      <circle cx="14" cy="14" r="1.35" fill="currentColor" stroke="none" />
      <circle cx="19" cy="6" r="1.45" fill="currentColor" stroke="none" />
      <circle cx="6" cy="5" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}
