import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ASPECTS,
  SIGN_ELEMENTS,
  SIGNS,
  houseOfLon,
  norm,
  signOf,
  type Aspect,
  type NatalChart,
  type Position,
} from "@/lib/astro";
import {
  ASPECT_STYLE,
  ELEMENT_THEME,
  MANDALA_CENTER,
  MANDALA_SIZE,
  R_CORE,
  R_ECLIPTIC_RING,
  R_HOUSE_LABEL,
  R_NATAL_RING,
  R_OUTER_FRAME,
  R_TRANSIT_DOT,
  R_TRANSIT_RING,
  R_ZODIAC_GLYPH,
  R_ZODIAC_INNER,
  R_ZODIAC_OUTER,
  arcMidpointLon,
  polar,
  sectorArcPath,
  spreadLongitudes,
} from "@/lib/mandala-geometry";
import { AspectGlyphShapes, PlanetGlyphShapes, ZodiacGlyphShapes } from "@/components/astro-glyphs";
import { cn } from "@/lib/utils";

export type MandalaLineMode = "personal" | "sky" | "both";

export type MandalaSelection =
  | { kind: "planet"; ring: "transit" | "natal"; point: Position }
  | { kind: "aspect"; scope: "personal" | "sky"; aspect: Aspect }
  | null;

interface WheelAspectEntry {
  id: string;
  scope: "personal" | "sky";
  aspect: Aspect;
}

interface MandalaWheelProps {
  natal: NatalChart;
  transits: Position[];
  lineMode: MandalaLineMode;
  activeAspects: ReadonlySet<string>;
  selection: MandalaSelection;
  onSelect: (sel: MandalaSelection) => void;
  zoom?: number;
  onZoomChange?: (nextZoom: number) => void;
  pan?: { x: number; y: number };
  onPanChange?: (nextPan: { x: number; y: number }) => void;
  enableZoomPan?: boolean;
  compact?: boolean;
  className?: string;
}

function aspectKey(scope: "personal" | "sky", a: Aspect) {
  return `${scope}|${a.transit.name}|${a.aspect.name}|${a.natal.name}`;
}

function planetMatchesAspect(sel: MandalaSelection, entry: WheelAspectEntry): boolean {
  if (!sel || sel.kind !== "planet") return false;
  if (sel.ring === "transit") {
    if (entry.scope === "personal") return entry.aspect.transit.name === sel.point.name;
    return entry.aspect.transit.name === sel.point.name || entry.aspect.natal.name === sel.point.name;
  }
  return entry.scope === "personal" && entry.aspect.natal.name === sel.point.name;
}

export function MandalaWheel({
  natal,
  transits,
  lineMode,
  activeAspects,
  selection,
  onSelect,
  zoom = 1,
  onZoomChange,
  pan = { x: 0, y: 0 },
  onPanChange,
  enableZoomPan = false,
  compact = false,
  className,
}: MandalaWheelProps) {
  const originLon = natal.asc ?? 0;
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [hoveredAspectId, setHoveredAspectId] = useState<string | null>(null);
  const [hoveredPlanetKey, setHoveredPlanetKey] = useState<string | null>(null);

  // Pointer tracking for smooth pan & pinch-to-zoom without triggering accidental clicks
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const gestureRef = useRef<{
    startPan: { x: number; y: number };
    startZoom: number;
    startCenter: { x: number; y: number };
    startDist: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);

  const clampZoom = (z: number) => Math.min(3.2, Math.max(1, Number(z.toFixed(2))));

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!enableZoomPan) return;
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const pts = Array.from(pointersRef.current.values());
      if (pts.length === 1) {
        gestureRef.current = {
          startPan: pan,
          startZoom: zoom,
          startCenter: pts[0],
          startDist: 0,
          moved: false,
        };
      } else if (pts.length === 2) {
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        gestureRef.current = {
          startPan: pan,
          startZoom: zoom,
          startCenter: { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 },
          startDist: dist,
          moved: true,
        };
      }
    },
    [enableZoomPan, pan, zoom],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!enableZoomPan || !pointersRef.current.has(e.pointerId)) return;
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const g = gestureRef.current;
      if (!g) return;
      const pts = Array.from(pointersRef.current.values());
      if (pts.length === 1 && zoom > 1.01) {
        const dx = pts[0].x - g.startCenter.x;
        const dy = pts[0].y - g.startCenter.y;
        if (Math.hypot(dx, dy) > 6) g.moved = true;
        if (g.moved && onPanChange) {
          const maxPan = (zoom - 1) * 210;
          onPanChange({
            x: Math.max(-maxPan, Math.min(maxPan, g.startPan.x + dx)),
            y: Math.max(-maxPan, Math.min(maxPan, g.startPan.y + dy)),
          });
        }
      } else if (pts.length >= 2 && g.startDist > 10) {
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const nextZoom = clampZoom(g.startZoom * (dist / g.startDist));
        onZoomChange?.(nextZoom);
        if (nextZoom <= 1.01) onPanChange?.({ x: 0, y: 0 });
        g.moved = true;
      }
    },
    [enableZoomPan, onPanChange, onZoomChange, zoom],
  );

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (gestureRef.current?.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
    }
    if (pointersRef.current.size === 0) gestureRef.current = null;
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || !enableZoomPan || !onZoomChange) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.22 : -0.22;
      const next = clampZoom(zoom + delta);
      onZoomChange(next);
      if (next <= 1.01) onPanChange?.({ x: 0, y: 0 });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [enableZoomPan, onPanChange, onZoomChange, zoom]);

  const safeSelect = useCallback(
    (sel: MandalaSelection) => {
      if (suppressClickRef.current) return;
      onSelect(sel);
    },
    [onSelect],
  );

  // Build natal ring nodes (planets + AC + MC)
  const natalNodes = useMemo(() => {
    const items: Position[] = [...natal.points];
    if (natal.asc != null) items.push({ name: "Ascendente", glyph: "AC", lon: natal.asc });
    if (natal.mc != null) items.push({ name: "Meio do Céu", glyph: "MC", lon: natal.mc });
    return spreadLongitudes(items, compact ? 13 : 11.5);
  }, [compact, natal]);

  // Build outer transit ring nodes
  const transitNodes = useMemo(
    () => spreadLongitudes(transits, compact ? 11 : 9.5),
    [compact, transits],
  );

  // Build aspect chords inside R_CORE
  const chords = useMemo<WheelAspectEntry[]>(() => {
    const list: WheelAspectEntry[] = [];
    if (lineMode === "personal" || lineMode === "both") {
      const natalTargets: Position[] = [...natal.points];
      if (natal.asc != null) natalTargets.push({ name: "Ascendente", glyph: "AC", lon: natal.asc });
      if (natal.mc != null) natalTargets.push({ name: "Meio do Céu", glyph: "MC", lon: natal.mc });
      for (const t of transits) {
        for (const n of natalTargets) {
          const diff = Math.abs(norm(t.lon - n.lon + 180) - 180);
          for (const a of ASPECTS) {
            if (!activeAspects.has(a.name)) continue;
            const orb = Math.abs(diff - a.angle);
            if (orb <= a.orb) {
              const aspect: Aspect = { transit: t, natal: n, aspect: a, orb };
              list.push({ id: aspectKey("personal", aspect), scope: "personal", aspect });
            }
          }
        }
      }
    }
    if (lineMode === "sky" || lineMode === "both") {
      for (let i = 0; i < transits.length; i++) {
        for (let j = i + 1; j < transits.length; j++) {
          const t1 = transits[i];
          const t2 = transits[j];
          const diff = Math.abs(norm(t1.lon - t2.lon + 180) - 180);
          for (const a of ASPECTS) {
            if (!activeAspects.has(a.name)) continue;
            const orb = Math.abs(diff - a.angle);
            if (orb <= a.orb) {
              const aspect: Aspect = { transit: t1, natal: t2, aspect: a, orb };
              list.push({ id: aspectKey("sky", aspect), scope: "sky", aspect });
            }
          }
        }
      }
    }
    // Tightest orb drawn last (on top)
    return list.sort((a, b) => b.aspect.orb - a.aspect.orb);
  }, [activeAspects, lineMode, natal, transits]);

  const selectedAspectId =
    selection?.kind === "aspect" ? aspectKey(selection.scope, selection.aspect) : null;

  // Compute ecliptic ruler ticks (every 1°, 5°, 10°)
  const ticks = useMemo(() => {
    const out: { lon: number; major: boolean; mid: boolean }[] = [];
    for (let deg = 0; deg < 360; deg += 2) {
      out.push({ lon: deg, major: deg % 10 === 0, mid: deg % 5 === 0 && deg % 10 !== 0 });
    }
    return out;
  }, []);

  const houseMidpoints = useMemo(() => {
    if (!natal.houses || natal.houses.length < 12) return [];
    return natal.houses.map((cusp, idx) => {
      const next = natal.houses![(idx + 1) % 12];
      return {
        num: idx + 1,
        cusp,
        midLon: arcMidpointLon(cusp, next),
      };
    });
  }, [natal.houses]);

  const highlightedChord = useMemo(() => {
    const targetId = hoveredAspectId ?? selectedAspectId;
    if (!targetId) return null;
    return chords.find((c) => c.id === targetId) ?? null;
  }, [chords, hoveredAspectId, selectedAspectId]);

  const hasAnySelection = Boolean(selection || hoveredAspectId || hoveredPlanetKey);

  return (
    <div
      ref={stageRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDoubleClick={() => {
        if (enableZoomPan) {
          onZoomChange?.(1);
          onPanChange?.({ x: 0, y: 0 });
        }
      }}
      className={cn(
        "relative select-none overflow-hidden flex items-center justify-center",
        enableZoomPan && zoom > 1.01 ? "cursor-grab active:cursor-grabbing" : "",
        enableZoomPan ? "touch-none" : "touch-manipulation",
        className,
      )}
    >
      <div
        className="w-full h-full flex items-center justify-center transition-transform duration-150 ease-out"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
        }}
      >
        <svg
          viewBox={`0 0 ${MANDALA_SIZE} ${MANDALA_SIZE}`}
          role="img"
          aria-label="Mandala astrológica bi-roda de mapa natal e trânsitos"
          className="w-full h-full max-w-full max-h-full overflow-visible drop-shadow-[0_12px_36px_rgba(4,2,20,0.65)]"
        >
          <defs>
            <radialGradient id="mandala-core-bg" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(22, 16, 62, 0.92)" />
              <stop offset="68%" stopColor="rgba(10, 7, 36, 0.88)" />
              <stop offset="100%" stopColor="rgba(6, 4, 24, 0.96)" />
            </radialGradient>
            <radialGradient id="mandala-outer-bed" cx="50%" cy="50%" r="50%">
              <stop offset="55%" stopColor="rgba(14, 10, 44, 0.72)" />
              <stop offset="86%" stopColor="rgba(30, 20, 82, 0.44)" />
              <stop offset="100%" stopColor="rgba(255, 255, 255, 0.08)" />
            </radialGradient>
            <filter id="mandala-neon" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="2.6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Click empty space to clear active inspection */}
          <circle
            cx={MANDALA_CENTER}
            cy={MANDALA_CENTER}
            r={R_OUTER_FRAME}
            fill="url(#mandala-outer-bed)"
            stroke="rgba(255,255,255,0.20)"
            strokeWidth={1.1}
            onClick={() => safeSelect(null)}
          />

          {/* Subtle transit track ring */}
          <circle
            cx={MANDALA_CENTER}
            cy={MANDALA_CENTER}
            r={R_TRANSIT_RING}
            fill="none"
            stroke="rgba(103, 232, 249, 0.14)"
            strokeWidth={1}
            strokeDasharray="2 5"
          />

          {/* 12 Zodiac sign sectors */}
          {SIGNS.map((signName, idx) => {
            const startLon = idx * 30;
            const endLon = startLon + 30;
            const elem = SIGN_ELEMENTS[idx];
            const theme = ELEMENT_THEME[elem];
            const mid = polar(startLon + 15, R_ZODIAC_GLYPH, originLon);
            const sepA = polar(startLon, R_ZODIAC_INNER, originLon);
            const sepB = polar(startLon, R_ZODIAC_OUTER, originLon);
            const glyphSize = compact ? 15 : 13.5;

            return (
              <g key={signName} className="pointer-events-none">
                <path
                  d={sectorArcPath(R_ZODIAC_INNER, R_ZODIAC_OUTER, startLon, endLon, originLon)}
                  fill={theme.fill}
                />
                <line
                  x1={sepA.x}
                  y1={sepA.y}
                  x2={sepB.x}
                  y2={sepB.y}
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth={1}
                />
                <g
                  transform={`translate(${mid.x - glyphSize / 2}, ${mid.y - glyphSize / 2}) scale(${glyphSize / 16})`}
                  color={theme.text}
                  stroke="currentColor"
                  fill="none"
                  strokeWidth={1.45}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={0.92}
                >
                  <ZodiacGlyphShapes sign={signName} />
                </g>
              </g>
            );
          })}

          {/* Zodiac outer & inner luminous rims */}
          <circle
            cx={MANDALA_CENTER}
            cy={MANDALA_CENTER}
            r={R_ZODIAC_OUTER}
            fill="none"
            stroke="rgba(255,255,255,0.34)"
            strokeWidth={1.25}
          />
          <circle
            cx={MANDALA_CENTER}
            cy={MANDALA_CENTER}
            r={R_ZODIAC_INNER}
            fill="none"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth={1.1}
          />
          <circle
            cx={MANDALA_CENTER}
            cy={MANDALA_CENTER}
            r={R_ECLIPTIC_RING}
            fill="none"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth={0.8}
          />

          {/* Ecliptic degree ticks */}
          <g className="pointer-events-none">
            {ticks.map((t) => {
              const rOut = R_ZODIAC_INNER;
              const rIn = t.major ? R_ECLIPTIC_RING - 2 : t.mid ? R_ECLIPTIC_RING + 2.5 : R_ECLIPTIC_RING + 5.5;
              const p1 = polar(t.lon, rIn, originLon);
              const p2 = polar(t.lon, rOut, originLon);
              return (
                <line
                  key={t.lon}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={t.major ? "rgba(255,255,255,0.42)" : "rgba(255,255,255,0.16)"}
                  strokeWidth={t.major ? 1.1 : 0.7}
                />
              );
            })}
          </g>

          {/* Subtle natal house wheel bed */}
          <circle
            cx={MANDALA_CENTER}
            cy={MANDALA_CENTER}
            r={R_NATAL_RING}
            fill="none"
            stroke="rgba(216, 180, 254, 0.16)"
            strokeWidth={0.9}
            strokeDasharray="2 4"
          />

          {/* 12 Placidus House Cusps & Numbers */}
          {houseMidpoints.map((h) => {
            const isAxis = h.num === 1 || h.num === 4 || h.num === 7 || h.num === 10;
            const inner = polar(h.cusp, R_CORE, originLon);
            const outer = polar(h.cusp, isAxis ? R_ZODIAC_OUTER : R_ZODIAC_INNER, originLon);
            const labelPos = polar(h.midLon, R_HOUSE_LABEL, originLon);
            return (
              <g key={h.num} className="pointer-events-none">
                <line
                  x1={inner.x}
                  y1={inner.y}
                  x2={outer.x}
                  y2={outer.y}
                  stroke={isAxis ? "rgba(233, 213, 255, 0.56)" : "rgba(255, 255, 255, 0.14)"}
                  strokeWidth={isAxis ? 1.45 : 0.85}
                />
                <text
                  x={labelPos.x}
                  y={labelPos.y + 3.5}
                  textAnchor="middle"
                  fill={isAxis ? "rgba(243, 232, 255, 0.82)" : "rgba(255, 255, 255, 0.45)"}
                  fontSize={compact ? 11 : 10}
                  fontWeight={isAxis ? 700 : 500}
                  style={{ fontVariantNumeric: "tabular-nums" }}
                >
                  {h.num}
                </text>
              </g>
            );
          })}

          {/* Inner cosmic core where aspect chords live */}
          <circle
            cx={MANDALA_CENTER}
            cy={MANDALA_CENTER}
            r={R_CORE}
            fill="url(#mandala-core-bg)"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth={1.2}
            onClick={() => safeSelect(null)}
          />

          {/* Aspect Chords inside R_CORE */}
          <g>
            {chords.map((entry) => {
              const style = ASPECT_STYLE[entry.aspect.aspect.name] ?? {
                color: "#e2e8f0",
                glow: "rgba(226,232,240,0.5)",
                kind: "harmônico",
              };
              const p1 = polar(entry.aspect.transit.lon, R_CORE - 2, originLon);
              const p2 = polar(entry.aspect.natal.lon, R_CORE - 2, originLon);
              const isSelected = selectedAspectId === entry.id || hoveredAspectId === entry.id;
              const isMatchedByPlanet = planetMatchesAspect(selection, entry);
              const isHighlighted = isSelected || isMatchedByPlanet;

              const baseOpacity =
                entry.scope === "sky" && lineMode === "both" ? 0.45 : 0.78;
              const opacity = hasAnySelection ? (isHighlighted ? 1 : 0.13) : baseOpacity;
              const strokeWidth = isHighlighted ? (compact ? 2.8 : 2.3) : entry.aspect.orb < 0.7 ? 1.55 : 1.1;

              return (
                <g
                  key={entry.id}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredAspectId(entry.id)}
                  onMouseLeave={() => setHoveredAspectId(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    safeSelect(
                      selectedAspectId === entry.id
                        ? null
                        : { kind: "aspect", scope: entry.scope, aspect: entry.aspect },
                    );
                  }}
                >
                  <line
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={style.color}
                    strokeWidth={strokeWidth}
                    strokeDasharray={entry.scope === "sky" && !style.dash ? "2.5 2.5" : style.dash}
                    strokeOpacity={opacity}
                    filter={isHighlighted ? "url(#mandala-neon)" : undefined}
                  />
                  {/* Generous invisible hit area for mobile touch */}
                  <line
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="transparent"
                    strokeWidth={14}
                  />
                </g>
              );
            })}
          </g>

          {/* Extension rays & midpoint badge for hovered/selected aspect chord */}
          {highlightedChord ? (() => {
            const { aspect, scope } = highlightedChord;
            const style = ASPECT_STYLE[aspect.aspect.name] ?? { color: "#ffffff" };
            const coreA = polar(aspect.transit.lon, R_CORE - 2, originLon);
            const coreB = polar(aspect.natal.lon, R_CORE - 2, originLon);
            const nodeA = polar(
              aspect.transit.lon,
              R_TRANSIT_RING - 16,
              originLon,
            );
            const nodeB = polar(
              aspect.natal.lon,
              scope === "sky" ? R_TRANSIT_RING - 16 : R_NATAL_RING + 14,
              originLon,
            );
            const midX = (coreA.x + coreB.x) / 2;
            const midY = (coreA.y + coreB.y) / 2;
            return (
              <g className="pointer-events-none">
                <line
                  x1={coreA.x}
                  y1={coreA.y}
                  x2={nodeA.x}
                  y2={nodeA.y}
                  stroke={style.color}
                  strokeWidth={1.15}
                  strokeDasharray="2 3"
                  opacity={0.78}
                />
                <line
                  x1={coreB.x}
                  y1={coreB.y}
                  x2={nodeB.x}
                  y2={nodeB.y}
                  stroke={style.color}
                  strokeWidth={1.15}
                  strokeDasharray="2 3"
                  opacity={0.78}
                />
                <circle
                  cx={midX}
                  cy={midY}
                  r={12}
                  fill="rgba(9, 6, 30, 0.92)"
                  stroke={style.color}
                  strokeWidth={1.3}
                />
                <g
                  transform={`translate(${midX - 7}, ${midY - 7}) scale(0.875)`}
                  color={style.color}
                  stroke="currentColor"
                  fill="none"
                  strokeWidth={1.55}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <AspectGlyphShapes aspect={aspect.aspect.name} />
                </g>
              </g>
            );
          })() : null}

          {/* Inner Ring: Natal Planets + AC/MC */}
          <g>
            {natalNodes.map(({ item: p, lon, displayLon }) => {
              const id = `natal|${p.name}`;
              const isSelected =
                selection?.kind === "planet" &&
                selection.ring === "natal" &&
                selection.point.name === p.name;
              const isConnected =
                (selection?.kind === "aspect" &&
                  selection.scope === "personal" &&
                  selection.aspect.natal.name === p.name) ||
                hoveredPlanetKey === id;
              const dimmed =
                hasAnySelection &&
                !isSelected &&
                !isConnected &&
                !(selection?.kind === "planet" &&
                  selection.ring === "transit" &&
                  chords.some(
                    (c) =>
                      c.scope === "personal" &&
                      c.aspect.transit.name === selection.point.name &&
                      c.aspect.natal.name === p.name,
                  ));

              const trueTickOuter = polar(lon, R_ECLIPTIC_RING, originLon);
              const trueTickInner = polar(lon, R_ECLIPTIC_RING - 8, originLon);
              const nodePos = polar(displayLon, R_NATAL_RING, originLon);
              const leaderEnd = polar(displayLon, R_NATAL_RING + 14, originLon);
              const badgeRadius = compact ? 15 : 13.5;
              const glyphSize = compact ? 17 : 15;
              const s = signOf(lon);
              const hNum = houseOfLon(lon, natal.houses);

              return (
                <g
                  key={id}
                  className="cursor-pointer"
                  opacity={dimmed ? 0.34 : 1}
                  role="button"
                  tabIndex={0}
                  aria-label={`Mapa natal: ${p.name} em ${s.label}${hNum ? `, Casa ${hNum}` : ""}`}
                  onMouseEnter={() => setHoveredPlanetKey(id)}
                  onMouseLeave={() => setHoveredPlanetKey(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    safeSelect(isSelected ? null : { kind: "planet", ring: "natal", point: p });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelect(isSelected ? null : { kind: "planet", ring: "natal", point: p });
                    }
                  }}
                >
                  <title>{`Natal · ${p.name}: ${s.label}${p.retro ? " ℞" : ""}${hNum ? ` (Casa ${hNum})` : ""}`}</title>
                  <line
                    x1={trueTickInner.x}
                    y1={trueTickInner.y}
                    x2={trueTickOuter.x}
                    y2={trueTickOuter.y}
                    stroke="#e9d5ff"
                    strokeWidth={1.35}
                    opacity={0.78}
                  />
                  <line
                    x1={trueTickInner.x}
                    y1={trueTickInner.y}
                    x2={leaderEnd.x}
                    y2={leaderEnd.y}
                    stroke="rgba(233, 213, 255, 0.32)"
                    strokeWidth={0.85}
                  />
                  <circle cx={nodePos.x} cy={nodePos.y} r={46} fill="#000" fillOpacity={0} />
                  <circle cx={nodePos.x}
                    cy={nodePos.y}
                    r={badgeRadius}
                    fill={isSelected || isConnected ? "rgba(192, 132, 252, 0.34)" : "rgba(18, 12, 48, 0.88)"}
                    stroke={isSelected || isConnected ? "#f3e8ff" : "rgba(233, 213, 255, 0.56)"}
                    strokeWidth={isSelected || isConnected ? 1.8 : 1.05}
                    filter={isSelected || isConnected ? "url(#mandala-neon)" : undefined}
                  />
                  <g
                    transform={`translate(${nodePos.x - glyphSize / 2}, ${nodePos.y - glyphSize / 2}) scale(${glyphSize / 16})`}
                    color="#f5e9ff"
                    stroke="currentColor"
                    fill="none"
                    strokeWidth={1.45}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <PlanetGlyphShapes planet={p.name} />
                  </g>
                  {p.retro ? (
                    <text
                      x={nodePos.x + badgeRadius * 0.72}
                      y={nodePos.y + badgeRadius * 0.78}
                      fill="#f0abfc"
                      fontSize={8.5}
                      fontWeight={700}
                    >
                      ℞
                    </text>
                  ) : null}
                </g>
              );
            })}
          </g>

          {/* Outer Ring: Transiting Planets ("Por fora") */}
          <g>
            {transitNodes.map(({ item: p, lon, displayLon }) => {
              const id = `transit|${p.name}`;
              const isSelected =
                selection?.kind === "planet" &&
                selection.ring === "transit" &&
                selection.point.name === p.name;
              const isConnected =
                (selection?.kind === "aspect" &&
                  (selection.aspect.transit.name === p.name ||
                    (selection.scope === "sky" && selection.aspect.natal.name === p.name))) ||
                hoveredPlanetKey === id;
              const dimmed =
                hasAnySelection &&
                !isSelected &&
                !isConnected &&
                !(
                  selection?.kind === "planet" &&
                  chords.some(
                    (c) =>
                      (selection.ring === "natal" &&
                        c.scope === "personal" &&
                        c.aspect.natal.name === selection.point.name &&
                        c.aspect.transit.name === p.name) ||
                      (selection.ring === "transit" &&
                        c.scope === "sky" &&
                        ((c.aspect.transit.name === selection.point.name && c.aspect.natal.name === p.name) ||
                          (c.aspect.natal.name === selection.point.name && c.aspect.transit.name === p.name))),
                  )
                );

              const dotPos = polar(lon, R_TRANSIT_DOT, originLon);
              const nodePos = polar(displayLon, R_TRANSIT_RING, originLon);
              const badgeRadius = compact ? 16 : 14.5;
              const glyphSize = compact ? 18 : 16;
              const s = signOf(lon);
              const hNum = houseOfLon(lon, natal.houses);

              return (
                <g
                  key={id}
                  className="cursor-pointer"
                  opacity={dimmed ? 0.34 : 1}
                  role="button"
                  tabIndex={0}
                  aria-label={`Trânsito: ${p.name} em ${s.label}${hNum ? `, Casa ${hNum} natal` : ""}`}
                  onMouseEnter={() => setHoveredPlanetKey(id)}
                  onMouseLeave={() => setHoveredPlanetKey(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    safeSelect(isSelected ? null : { kind: "planet", ring: "transit", point: p });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelect(isSelected ? null : { kind: "planet", ring: "transit", point: p });
                    }
                  }}
                >
                  <title>{`Trânsito · ${p.name}: ${s.label}${p.retro ? " ℞" : ""}${hNum ? ` (Casa ${hNum} natal)` : ""}`}</title>
                  <line
                    x1={dotPos.x}
                    y1={dotPos.y}
                    x2={nodePos.x}
                    y2={nodePos.y}
                    stroke="rgba(103, 232, 249, 0.45)"
                    strokeWidth={1}
                  />
                  <circle
                    cx={dotPos.x}
                    cy={dotPos.y}
                    r={2.5}
                    fill="#67e8f9"
                  />
                  <circle cx={nodePos.x} cy={nodePos.y} r={46} fill="#000" fillOpacity={0} />
                  <circle cx={nodePos.x}
                    cy={nodePos.y}
                    r={badgeRadius}
                    fill={isSelected || isConnected ? "rgba(34, 211, 238, 0.32)" : "rgba(10, 18, 46, 0.92)"}
                    stroke={isSelected || isConnected ? "#a5f3fc" : "rgba(103, 232, 249, 0.65)"}
                    strokeWidth={isSelected || isConnected ? 1.85 : 1.15}
                    filter={isSelected || isConnected ? "url(#mandala-neon)" : undefined}
                  />
                  <g
                    transform={`translate(${nodePos.x - glyphSize / 2}, ${nodePos.y - glyphSize / 2}) scale(${glyphSize / 16})`}
                    color="#cffafe"
                    stroke="currentColor"
                    fill="none"
                    strokeWidth={1.45}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <PlanetGlyphShapes planet={p.name} />
                  </g>
                  {p.retro ? (
                    <text
                      x={nodePos.x + badgeRadius * 0.72}
                      y={nodePos.y + badgeRadius * 0.78}
                      fill="#fda4af"
                      fontSize={9}
                      fontWeight={700}
                    >
                      ℞
                    </text>
                  ) : null}
                </g>
              );
            })}
          </g>

          {/* Crisp AC / DC / MC / IC axis markers tucked along the horizon & meridian cusps */}
          {natal.asc != null ? (() => {
            const ac = polar(natal.asc + 2.8, R_ECLIPTIC_RING - 12, originLon);
            const dc = polar(natal.asc + 182.8, R_ECLIPTIC_RING - 12, originLon);
            return (
              <g className="pointer-events-none">
                <text x={ac.x} y={ac.y + 3} textAnchor="middle" fill="rgba(243, 232, 255, 0.88)" fontSize={9} fontWeight={700}>
                  AC
                </text>
                <text x={dc.x} y={dc.y + 3} textAnchor="middle" fill="rgba(243, 232, 255, 0.62)" fontSize={8.5} fontWeight={600}>
                  DC
                </text>
              </g>
            );
          })() : null}
          {natal.mc != null ? (() => {
            const mc = polar(natal.mc + 2.8, R_ECLIPTIC_RING - 12, originLon);
            const ic = polar(natal.mc + 182.8, R_ECLIPTIC_RING - 12, originLon);
            return (
              <g className="pointer-events-none">
                <text x={mc.x} y={mc.y + 3} textAnchor="middle" fill="rgba(243, 232, 255, 0.88)" fontSize={9} fontWeight={700}>
                  MC
                </text>
                <text x={ic.x} y={ic.y + 3} textAnchor="middle" fill="rgba(243, 232, 255, 0.62)" fontSize={8.5} fontWeight={600}>
                  IC
                </text>
              </g>
            );
          })() : null}
        </svg>
      </div>
    </div>
  );
}
