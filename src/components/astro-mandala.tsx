import { useCallback, useEffect, useMemo, useState } from "react";
import {
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconMaximize,
  IconMinus,
  IconPlus,
  IconRotateClockwise,
  IconSparkles,
  IconX,
} from "@tabler/icons-react";
import {
  ASPECTS,
  aspectTiming,
  computeTransitsAt,
  currentWallClock,
  describeAspect,
  describeSkyAspect,
  formatWhen,
  houseOfLon,
  moonPhase,
  signOf,
  skyAspects,
  transitAspects,
  zonedToUtc,
  type Aspect,
  type AspectTiming,
  type NatalChart,
  type Position,
} from "@/lib/astro";
import { ASPECT_STYLE } from "@/lib/mandala-geometry";
import { AspectGlyph, PlanetGlyph, ZodiacGlyph } from "@/components/astro-glyphs";
import { MandalaWheel, type MandalaLineMode, type MandalaSelection } from "@/components/mandala-wheel";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AstrologerChat, type AstrologerTopicContext } from "@/components/astrologer-chat";
import type { IsoDate } from "@/lib/week-utils";
import { cn } from "@/lib/utils";

interface AstroMandalaProps {
  natal: NatalChart;
  selectedDay: IsoDate;
  fallbackTransits?: Position[];
  timeZone: string;
}

const ALL_ASPECT_NAMES = ASPECTS.map((a) => a.name);

function shiftDateTime(isoDate: string, time: string, deltaMinutes: number, timeZone: string): { date: string; time: string } {
  const utc = zonedToUtc(isoDate, time, timeZone);
  const shifted = new Date(utc.getTime() + deltaMinutes * 60000);
  return currentWallClock(timeZone, shifted);
}

function formatPtDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-");
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 720;
  return Math.max(0, Math.min(1435, h * 60 + m));
}

function minutesToTime(mins: number): string {
  const clamped = Math.max(0, Math.min(1435, Math.round(mins)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function AstroMandala({
  natal,
  selectedDay,
  fallbackTransits,
  timeZone,
}: AstroMandalaProps) {
  const [expanded, setExpanded] = useState(false);
  const [lineMode, setLineMode] = useState<MandalaLineMode>("personal");
  const [activeAspects, setActiveAspects] = useState<Set<string>>(() => new Set(ALL_ASPECT_NAMES));
  const [when, setWhen] = useState<{ date: string; time: string }>(() => ({
    date: selectedDay,
    time: currentWallClock(timeZone).time,
  }));
  const [transits, setTransits] = useState<Position[]>(fallbackTransits ?? []);
  const [selection, setSelection] = useState<MandalaSelection>(null);
  const [aspectTimeWindow, setAspectTimeWindow] = useState<AspectTiming | null>(null);
  const [topic, setTopic] = useState<AstrologerTopicContext | null>(null);
  const [topicChatOpen, setTopicChatOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  // Sync mandala date when user picks another weekday pill in the astral panel
  useEffect(() => {
    setWhen((prev) => (prev.date === selectedDay ? prev : { ...prev, date: selectedDay }));
  }, [selectedDay]);

  // Recompute exact planetary ephemeris whenever date/time/timezone changes
  useEffect(() => {
    let alive = true;
    computeTransitsAt(when.date, when.time, timeZone)
      .then((pts) => {
        if (alive) setTransits(pts);
      })
      .catch(() => {
        if (alive && fallbackTransits?.length) setTransits(fallbackTransits);
      });
    return () => {
      alive = false;
    };
  }, [when.date, when.time, timeZone, fallbackTransits]);

  // Compute all within-orb aspects for counts, inspector & lists
  const allPersonalAspects = useMemo(
    () => (transits.length ? transitAspects(transits, natal, 100) : []),
    [natal, transits],
  );
  const allSkyAspects = useMemo(
    () => (transits.length ? skyAspects(transits, 100) : []),
    [transits],
  );

  const visibleAspects = useMemo(() => {
    const out: { scope: "personal" | "sky"; aspect: Aspect }[] = [];
    if (lineMode === "personal" || lineMode === "both") {
      for (const a of allPersonalAspects) {
        if (activeAspects.has(a.aspect.name)) out.push({ scope: "personal", aspect: a });
      }
    }
    if (lineMode === "sky" || lineMode === "both") {
      for (const a of allSkyAspects) {
        if (activeAspects.has(a.aspect.name)) out.push({ scope: "sky", aspect: a });
      }
    }
    return out.sort((x, y) => x.aspect.orb - y.aspect.orb);
  }, [activeAspects, allPersonalAspects, allSkyAspects, lineMode]);

  // Counts per aspect type for the current mode
  const aspectCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const a of ASPECTS) map[a.name] = 0;
    const pool =
      lineMode === "personal"
        ? allPersonalAspects
        : lineMode === "sky"
          ? allSkyAspects
          : [...allPersonalAspects, ...allSkyAspects];
    for (const item of pool) {
      map[item.aspect.name] = (map[item.aspect.name] ?? 0) + 1;
    }
    return map;
  }, [allPersonalAspects, allSkyAspects, lineMode]);

  // Keep selected planet synced with fresh ephemeris coordinates when spinning time
  const liveSelection = useMemo<MandalaSelection>(() => {
    if (!selection) return null;
    if (selection.kind === "planet") {
      if (selection.ring === "transit") {
        const updated = transits.find((t) => t.name === selection.point.name);
        return updated ? { ...selection, point: updated } : selection;
      }
      return selection;
    }
    // Keep selected aspect synchronized by planet pair + aspect name
    const pool = selection.scope === "personal" ? allPersonalAspects : allSkyAspects;
    const updatedAspect = pool.find(
      (a) =>
        a.transit.name === selection.aspect.transit.name &&
        a.natal.name === selection.aspect.natal.name &&
        a.aspect.name === selection.aspect.aspect.name,
    );
    if (updatedAspect) return { ...selection, aspect: updatedAspect };
    return selection;
  }, [allPersonalAspects, allSkyAspects, selection, transits]);

  // Lookup start/exact/end timing whenever an aspect chord is inspected
  useEffect(() => {
    if (!liveSelection || liveSelection.kind !== "aspect") {
      setAspectTimeWindow(null);
      return;
    }
    let alive = true;
    const around = zonedToUtc(when.date, when.time, timeZone);
    const fixedLon = liveSelection.scope === "personal" ? liveSelection.aspect.natal.lon : undefined;
    aspectTiming(liveSelection.aspect, around, fixedLon)
      .then((res) => {
        if (alive) setAspectTimeWindow(res);
      })
      .catch(() => {
        if (alive) setAspectTimeWindow(null);
      });
    return () => {
      alive = false;
    };
  }, [liveSelection, timeZone, when.date, when.time]);

  const phase = useMemo(() => (transits.length >= 2 ? moonPhase(transits) : null), [transits]);

  const toggleAspectFilter = useCallback((name: string) => {
    setActiveAspects((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }, []);

  const stepMinutes = useCallback(
    (delta: number) => {
      setWhen((prev) => shiftDateTime(prev.date, prev.time, delta, timeZone));
    },
    [timeZone],
  );

  const jumpToNow = useCallback(() => {
    setWhen(currentWallClock(timeZone));
  }, [timeZone]);

  const resetZoomPan = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const openTopicChat = (next: AstrologerTopicContext) => {
    setTopic(next);
    setTopicChatOpen(true);
  };

  const askAstrologerButton = (next: AstrologerTopicContext) => (
    <Button
      type="button"
      onClick={() => openTopicChat(next)}
      className="mt-1 h-11 w-full rounded-xl bg-gradient-to-r from-[#8d49f7] to-[#6b53ff] text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(122,78,251,0.6)] hover:opacity-95"
    >
      <IconSparkles className="mr-1.5 size-4" />
      Perguntar ao astrólogo IA
    </Button>
  );

  const topicAstro = phase
    ? { transits, phase, aspects: allPersonalAspects }
    : undefined;

  const renderInspectorContent = (isCompact: boolean) => {
    if (!liveSelection) {
      const top = visibleAspects.slice(0, isCompact ? 2 : 5);
      return (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-white/70">
            Toque em qualquer planeta ou linha luminosa na mandala para inspecionar grau, casa natal e orbe.
          </p>
          {top.length ? (
            <ul className="flex flex-col gap-1.5">
              {top.map((entry, idx) => {
                const st = ASPECT_STYLE[entry.aspect.aspect.name];
                return (
                  <li key={`${entry.scope}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => setSelection({ kind: "aspect", scope: entry.scope, aspect: entry.aspect })}
                      className="w-full flex items-center justify-between gap-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1.5 text-left text-xs transition-colors"
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                        <span
                          className="size-2 rounded-full shrink-0"
                          style={{ backgroundColor: st?.color ?? "#fff" }}
                        />
                        <PlanetGlyph planet={entry.aspect.transit.name} className="size-3.5 text-cyan-200" />
                        <AspectGlyph aspect={entry.aspect.aspect.name} className="size-3 text-white/80" />
                        <PlanetGlyph planet={entry.aspect.natal.name} className="size-3.5 text-purple-200" />
                        <span className="truncate text-white/90">
                          {entry.scope === "personal"
                            ? describeAspect(entry.aspect)
                            : describeSkyAspect(entry.aspect)}
                        </span>
                      </span>
                      <span className="font-mono tabular-nums text-[11px] text-white/60 shrink-0">
                        {entry.aspect.orb.toFixed(1)}°
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-xs text-white/55">Nenhum aspecto ativo com os filtros atuais.</p>
          )}
        </div>
      );
    }

    if (liveSelection.kind === "planet") {
      const p = liveSelection.point;
      const s = signOf(p.lon);
      const house = houseOfLon(p.lon, natal.houses);
      const related = visibleAspects.filter((entry) =>
        liveSelection.ring === "transit"
          ? entry.aspect.transit.name === p.name ||
            (entry.scope === "sky" && entry.aspect.natal.name === p.name)
          : entry.scope === "personal" && entry.aspect.natal.name === p.name,
      );

      return (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-xl border",
                  liveSelection.ring === "transit"
                    ? "bg-cyan-400/15 border-cyan-300/40 text-cyan-100"
                    : "bg-purple-400/15 border-purple-300/40 text-purple-100",
                )}
              >
                <PlanetGlyph planet={p.name} className="size-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-sm font-semibold text-white">{p.name}</span>
                  {p.retro ? (
                    <span className="rounded-md bg-rose-400/20 px-1.5 py-0.5 text-[10px] font-semibold text-rose-200">
                      ℞ Retrógrado
                    </span>
                  ) : null}
                  <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] text-white/75">
                    {liveSelection.ring === "transit" ? "Trânsito (fora)" : "Mapa natal (dentro)"}
                  </span>
                </div>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs font-mono tabular-nums text-white/80">
                  <ZodiacGlyph sign={s.sign} className="size-3.5 text-white/85" />
                  <span>{s.label}</span>
                  <span className="text-white/40">·</span>
                  <span className="font-sans text-white/70">{s.element}</span>
                  {house ? (
                    <>
                      <span className="text-white/40">·</span>
                      <span className="font-sans text-white/85">Casa {house}</span>
                    </>
                  ) : null}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelection(null)}
              aria-label="Limpar seleção"
              className="rounded-lg p-1 text-white/55 hover:bg-white/10 hover:text-white"
            >
              <IconX className="size-3.5" />
            </button>
          </div>

          {!isCompact ? (
            <div className="flex flex-col gap-1">
              <span className="text-[11px] uppercase tracking-wider text-white/50">
                Aspectos ativos ({related.length})
              </span>
              {related.length ? (
                <ul className="flex flex-col gap-1 max-h-36 overflow-y-auto pr-1">
                  {related.map((entry, idx) => {
                    const st = ASPECT_STYLE[entry.aspect.aspect.name];
                    return (
                      <li key={idx}>
                        <button
                          type="button"
                          onClick={() => setSelection({ kind: "aspect", scope: entry.scope, aspect: entry.aspect })}
                          className="w-full flex items-center justify-between gap-2 rounded-lg bg-white/5 hover:bg-white/10 px-2 py-1 text-xs transition-colors"
                        >
                          <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                            <span className="size-1.5 rounded-full shrink-0" style={{ backgroundColor: st?.color }} />
                            <PlanetGlyph planet={entry.aspect.transit.name} className="size-3 text-cyan-200" />
                            <AspectGlyph aspect={entry.aspect.aspect.name} className="size-3 text-white/80" />
                            <PlanetGlyph planet={entry.aspect.natal.name} className="size-3 text-purple-200" />
                            <span className="truncate text-white/85">
                              {entry.scope === "personal" ? describeAspect(entry.aspect) : describeSkyAspect(entry.aspect)}
                            </span>
                          </span>
                          <span className="font-mono tabular-nums text-[11px] text-white/60 shrink-0">
                            {entry.aspect.orb.toFixed(2)}°
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-xs text-white/55">Sem aspectos nos filtros selecionados.</p>
              )}
            </div>
          ) : null}

          {askAstrologerButton({
            title: `${p.name} em ${s.sign}`,
            date: when.date,
            time: when.time,
            lines: [
              `${liveSelection.ring === "transit" ? "Planeta em trânsito" : "Planeta natal"}: ${p.name} em ${s.label}${p.retro ? " (retrógrado)" : ""}`,
              ...(house ? [`Casa: ${house}`] : []),
              `Mandala em ${formatPtDate(when.date)} às ${when.time}`,
              ...related.slice(0, 5).map(
                (entry) =>
                  `- ${entry.scope === "personal" ? describeAspect(entry.aspect) : describeSkyAspect(entry.aspect)} (orbe ${entry.aspect.orb.toFixed(1)}°)`,
              ),
            ],
          })}
        </div>
      );
    }

    // Selected Aspect Chord
    const { aspect: a, scope } = liveSelection;
    const st = ASPECT_STYLE[a.aspect.name];
    const s1 = signOf(a.transit.lon);
    const s2 = signOf(a.natal.lon);
    const h1 = houseOfLon(a.transit.lon, natal.houses);
    const h2 = houseOfLon(a.natal.lon, natal.houses);

    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold"
                style={{ backgroundColor: `${st?.color ?? "#fff"}24`, color: st?.color ?? "#fff" }}
              >
                <AspectGlyph aspect={a.aspect.name} className="size-3" />
                <span className="capitalize">{a.aspect.name}</span>
              </span>
              <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] text-white/75">
                {scope === "personal" ? "Trânsito ↔ Natal" : "Céu geral"}
              </span>
              <span className="font-mono tabular-nums text-[11px] text-white/75">
                Orbe {a.orb.toFixed(2)}°
              </span>
            </div>
            <p className="mt-1 text-sm font-medium text-white">
              {scope === "personal" ? describeAspect(a) : describeSkyAspect(a)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelection(null)}
            aria-label="Limpar seleção"
            className="rounded-lg p-1 text-white/55 hover:bg-white/10 hover:text-white"
          >
            <IconX className="size-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 text-[11px] text-white/80">
          <div className="rounded-xl bg-white/5 border border-white/10 px-2.5 py-1.5 min-w-0">
            <div className="flex items-center gap-1 text-cyan-200 font-medium">
              <PlanetGlyph planet={a.transit.name} className="size-3" />
              <span className="truncate">{a.transit.name}</span>
            </div>
            <div className="mt-0.5 font-mono tabular-nums text-white/75 truncate">
              {s1.label}
            </div>
            {h1 ? <div className="text-[10px] text-white/55">Casa {h1} natal</div> : null}
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 px-2.5 py-1.5 min-w-0">
            <div className="flex items-center gap-1 text-purple-200 font-medium">
              <PlanetGlyph planet={a.natal.name} className="size-3" />
              <span className="truncate">{a.natal.name}</span>
            </div>
            <div className="mt-0.5 font-mono tabular-nums text-white/75 truncate">
              {s2.label}
            </div>
            {h2 ? <div className="text-[10px] text-white/55">Casa {h2} natal</div> : null}
          </div>
        </div>

        {aspectTimeWindow ? (
          <p className="text-[11px] font-mono tabular-nums text-white/70">
            Início {formatWhen(aspectTimeWindow.start)} · <span className="text-white font-semibold">Exato {formatWhen(aspectTimeWindow.exact)}</span> · Fim {formatWhen(aspectTimeWindow.end)}
          </p>
        ) : null}

        {askAstrologerButton({
          title: scope === "personal" ? describeAspect(a) : describeSkyAspect(a),
          date: when.date,
          time: when.time,
          lines: [
            `Aspecto: ${a.aspect.name} (orbe ${a.orb.toFixed(2)}°) — ${scope === "personal" ? "trânsito sobre o mapa natal" : "céu geral"}`,
            `${a.transit.name} em ${s1.label}${h1 ? ` (casa ${h1} natal)` : ""}`,
            `${a.natal.name} em ${s2.label}${h2 ? ` (casa ${h2} natal)` : ""}`,
            ...(aspectTimeWindow
              ? [`Janela: início ${formatWhen(aspectTimeWindow.start)} · exato ${formatWhen(aspectTimeWindow.exact)} · fim ${formatWhen(aspectTimeWindow.end)}`]
              : []),
            `Mandala em ${formatPtDate(when.date)} às ${when.time}`,
          ],
        })}
      </div>
    );
  };

  const renderModeSwitcher = (compactLabels = false) => (
    <div
      role="group"
      aria-label="Tipo de linhas da mandala"
      className="grid grid-cols-3 gap-1 rounded-2xl bg-white/10 p-1"
    >
      {(
        [
          { id: "personal", short: "Pessoal", full: "Pessoais" },
          { id: "sky", short: "Céu geral", full: "Céu geral" },
          { id: "both", short: "Ambos", full: "Ambos" },
        ] as const
      ).map((opt) => {
        const active = lineMode === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => setLineMode(opt.id)}
            className={cn(
              "rounded-xl px-2 py-1.5 text-xs font-medium transition-colors",
              active
                ? "bg-white text-[color:var(--tint-pill-text)] shadow-sm"
                : "text-white/75 hover:text-white hover:bg-white/10",
            )}
          >
            {compactLabels ? opt.short : opt.full}
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      {/* Inline card inside AstroPanel */}
      <section className="card-tonal flex flex-col gap-3 rounded-3xl p-5 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold leading-tight">Mandala cósmica</h2>
            <p className="text-xs font-mono tabular-nums text-white/65">
              {formatPtDate(when.date)} · {when.time}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setExpanded(true)}
            className="liquid-glass-pill h-8 rounded-full px-3 text-xs font-medium text-white hover:text-white shrink-0"
          >
            <IconMaximize className="mr-1.5 size-3.5" />
            <span>Expandir</span>
          </Button>
        </div>

        {renderModeSwitcher(true)}

        <div className="w-full aspect-square max-w-[340px] mx-auto">
          <MandalaWheel
            natal={natal}
            transits={transits}
            lineMode={lineMode}
            activeAspects={activeAspects}
            selection={liveSelection}
            onSelect={setSelection}
            compact
            className="w-full h-full"
          />
        </div>

        {/* Micro time-stepper inside preview card */}
        <div className="flex items-center justify-between gap-1 rounded-2xl bg-white/5 border border-white/10 px-2 py-1.5">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => stepMinutes(-1440)}
              className="rounded-lg px-2 py-1 text-[11px] font-mono tabular-nums text-white/80 hover:bg-white/10"
              title="Voltar 1 dia"
            >
              -1d
            </button>
            <button
              type="button"
              onClick={() => stepMinutes(-60)}
              className="rounded-lg px-2 py-1 text-[11px] font-mono tabular-nums text-white/80 hover:bg-white/10"
              title="Voltar 1 hora"
            >
              -1h
            </button>
          </div>
          <button
            type="button"
            onClick={jumpToNow}
            className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-medium text-cyan-100 hover:bg-white/20"
            title="Ir para o céu de agora"
          >
            <IconClock className="size-3" />
            <span>Agora</span>
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => stepMinutes(60)}
              className="rounded-lg px-2 py-1 text-[11px] font-mono tabular-nums text-white/80 hover:bg-white/10"
              title="Avançar 1 hora"
            >
              +1h
            </button>
            <button
              type="button"
              onClick={() => stepMinutes(1440)}
              className="rounded-lg px-2 py-1 text-[11px] font-mono tabular-nums text-white/80 hover:bg-white/10"
              title="Avançar 1 dia"
            >
              +1d
            </button>
          </div>
        </div>

        {/* Inline compact inspector */}
        <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
          {renderInspectorContent(true)}
        </div>
      </section>

      {/* Fullscreen Cosmic Observatory Dialog */}
      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent
          className="max-w-[min(96vw,1280px)] w-full h-[92dvh] sm:h-[90dvh] p-0 overflow-hidden rounded-3xl border border-white/25 bg-[#09061f]/95 text-white backdrop-blur-2xl shadow-2xl flex flex-col"
        >
          <DialogTitle className="sr-only">Mandala Astrológica Interativa</DialogTitle>
          <DialogDescription className="sr-only">
            Visualização em tela cheia do mapa natal interno e trânsitos planetários externos com controle temporal, filtros de aspectos e inspetor detalhado.
          </DialogDescription>

          {/* Top Observatory Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 px-4 sm:px-6 py-3 pr-12 shrink-0 bg-white/[0.03]">
            <div className="flex items-center gap-3 min-w-0">
              <h2 className="text-base sm:text-lg font-semibold tracking-tight text-white">
                Mandala Bi-Roda Interativa
              </h2>
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-mono tabular-nums text-cyan-100">
                {formatPtDate(when.date)} · {when.time}
              </span>
              {phase ? (
                <span className="hidden md:inline text-xs text-white/65">
                  {phase.name} · {phase.illumination}% iluminada
                </span>
              ) : null}
            </div>

            {/* Zoom & Pan HUD */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = Math.max(1, Number((zoom - 0.35).toFixed(2)));
                  setZoom(next);
                  if (next <= 1.01) setPan({ x: 0, y: 0 });
                }}
                aria-label="Reduzir zoom"
                className="liquid-glass-pill flex size-8 items-center justify-center rounded-full text-white"
              >
                <IconMinus className="size-3.5" />
              </button>
              <span className="w-11 text-center font-mono tabular-nums text-xs text-white/80">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3.2, Number((z + 0.35).toFixed(2))))}
                aria-label="Aumentar zoom"
                className="liquid-glass-pill flex size-8 items-center justify-center rounded-full text-white"
              >
                <IconPlus className="size-3.5" />
              </button>
              {zoom > 1.01 || pan.x !== 0 || pan.y !== 0 ? (
                <button
                  type="button"
                  onClick={resetZoomPan}
                  aria-label="Resetar enquadramento"
                  className="liquid-glass-pill flex h-8 items-center gap-1 rounded-full px-2.5 text-xs text-white"
                >
                  <IconRotateClockwise className="size-3.5" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
              ) : null}
            </div>
          </div>

          {/* Main Asymmetric Observatory Body */}
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
            {/* Wheel Stage */}
            <div className="relative flex-1 min-h-[340px] sm:min-h-[420px] lg:min-h-0 flex flex-col items-center justify-center p-3 sm:p-5 bg-[radial-gradient(circle_at_50%_45%,rgba(124,58,237,0.16),transparent_65%)]">
              <MandalaWheel
                natal={natal}
                transits={transits}
                lineMode={lineMode}
                activeAspects={activeAspects}
                selection={liveSelection}
                onSelect={setSelection}
                zoom={zoom}
                onZoomChange={setZoom}
                pan={pan}
                onPanChange={setPan}
                enableZoomPan
                className="w-full h-full max-w-[640px] max-h-[640px] aspect-square"
              />
              <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-white/60 text-center">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-cyan-300" />
                  Por fora: Trânsitos do momento
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-purple-300" />
                  Por dentro: Seu mapa natal
                </span>
                <span className="hidden sm:inline text-white/45">
                  · Pinça/scroll para zoom · Toque em astros e linhas
                </span>
              </div>
            </div>

            {/* Control & Inspector Console */}
            <aside className="w-full lg:w-[400px] xl:w-[430px] shrink-0 border-t lg:border-t-0 lg:border-l border-white/12 bg-white/[0.025] p-4 sm:p-5 flex flex-col gap-4 lg:overflow-y-auto">
              {/* 1. Line mode switcher */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[11px] font-medium uppercase tracking-wider text-white/55">
                  Camada de aspectos
                </span>
                {renderModeSwitcher(false)}
              </div>

              {/* 2. Date & Time Rotation Machine */}
              <div className="flex flex-col gap-2.5 rounded-2xl bg-white/5 border border-white/10 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-white/55">
                    Girar data e hora
                  </span>
                  <button
                    type="button"
                    onClick={jumpToNow}
                    className="inline-flex items-center gap-1 rounded-full bg-cyan-400/15 border border-cyan-300/35 px-2.5 py-0.5 text-[11px] font-medium text-cyan-100 hover:bg-cyan-400/25"
                  >
                    <IconClock className="size-3" />
                    <span>Agora</span>
                  </button>
                </div>

                {/* Native date & time inputs with strict min-w-0 & 1-col stack on narrow viewports */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="flex flex-col gap-1 min-w-0">
                    <span className="text-[11px] text-white/60">Dia</span>
                    <input
                      type="date"
                      value={when.date}
                      onChange={(e) => {
                        if (e.target.value) setWhen((prev) => ({ ...prev, date: e.target.value }));
                      }}
                      className="min-w-0 w-full rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-mono tabular-nums text-white focus:border-cyan-300/60 focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1 min-w-0">
                    <span className="text-[11px] text-white/60">Hora</span>
                    <input
                      type="time"
                      value={when.time}
                      onChange={(e) => {
                        if (e.target.value) setWhen((prev) => ({ ...prev, time: e.target.value }));
                      }}
                      className="min-w-0 w-full rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-mono tabular-nums text-white focus:border-cyan-300/60 focus:outline-none"
                    />
                  </label>
                </div>

                {/* Smooth time scrubber slider */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-white/65">
                    <span>00:00</span>
                    <span className="text-cyan-200 font-semibold">{when.time}</span>
                    <span>23:55</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1435}
                    step={5}
                    value={timeToMinutes(when.time)}
                    aria-label="Deslizador de hora do dia"
                    onChange={(e) =>
                      setWhen((prev) => ({ ...prev, time: minutesToTime(Number(e.target.value)) }))
                    }
                    className="w-full accent-cyan-300 cursor-pointer"
                  />
                </div>

                {/* Quick step buttons */}
                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() => stepMinutes(-1440)}
                    className="inline-flex items-center justify-center gap-0.5 rounded-xl bg-white/10 hover:bg-white/20 py-1.5 text-xs font-mono tabular-nums text-white"
                  >
                    <IconChevronLeft className="size-3.5" />
                    <span>1d</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => stepMinutes(-60)}
                    className="inline-flex items-center justify-center gap-0.5 rounded-xl bg-white/10 hover:bg-white/20 py-1.5 text-xs font-mono tabular-nums text-white"
                  >
                    <IconChevronLeft className="size-3.5" />
                    <span>1h</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => stepMinutes(60)}
                    className="inline-flex items-center justify-center gap-0.5 rounded-xl bg-white/10 hover:bg-white/20 py-1.5 text-xs font-mono tabular-nums text-white"
                  >
                    <span>1h</span>
                    <IconChevronRight className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepMinutes(1440)}
                    className="inline-flex items-center justify-center gap-0.5 rounded-xl bg-white/10 hover:bg-white/20 py-1.5 text-xs font-mono tabular-nums text-white"
                  >
                    <span>1d</span>
                    <IconChevronRight className="size-3.5" />
                  </button>
                </div>
              </div>

              {/* 3. Aspect Type Filters */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-white/55">
                    Filtrar aspectos
                  </span>
                  {activeAspects.size < ALL_ASPECT_NAMES.length ? (
                    <button
                      type="button"
                      onClick={() => setActiveAspects(new Set(ALL_ASPECT_NAMES))}
                      className="text-[11px] text-cyan-200 hover:underline"
                    >
                      Mostrar todos
                    </button>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ASPECTS.map((a) => {
                    const enabled = activeAspects.has(a.name);
                    const st = ASPECT_STYLE[a.name];
                    const count = aspectCounts[a.name] ?? 0;
                    return (
                      <button
                        key={a.name}
                        type="button"
                        aria-pressed={enabled}
                        onClick={() => toggleAspectFilter(a.name)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs transition-all",
                          enabled
                            ? "bg-white/15 border-white/35 text-white shadow-sm"
                            : "bg-white/[0.03] border-white/10 text-white/45 hover:text-white/75",
                        )}
                      >
                        <span
                          className="size-2 rounded-full shrink-0"
                          style={{ backgroundColor: enabled ? st?.color : "rgba(255,255,255,0.25)" }}
                        />
                        <AspectGlyph aspect={a.name} className="size-3.5" />
                        <span className="capitalize">{a.name}</span>
                        <span className="font-mono tabular-nums text-[10px] text-white/60">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4. Cosmic Inspector Panel */}
              <div className="flex flex-col gap-2 rounded-2xl bg-white/5 border border-white/10 p-3.5">
                <span className="text-[11px] font-medium uppercase tracking-wider text-white/55">
                  Inspetor
                </span>
                {renderInspectorContent(false)}
              </div>
            </aside>
          </div>
        </DialogContent>
      </Dialog>

      {/* Chat do Astrólogo IA contextualizado na seleção da mandala */}
      <Dialog open={topicChatOpen} onOpenChange={setTopicChatOpen}>
        <DialogContent className="max-h-[92svh] overflow-y-auto border-white/20 bg-[#171133] text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-headline text-xl font-normal">
              {topic?.title ?? "Astrólogo IA"}
            </DialogTitle>
            <DialogDescription className="text-white/65">
              Respostas baseadas nos aspectos calculados para este ponto — sem inventar outros.
            </DialogDescription>
          </DialogHeader>
          {topic ? (
            <AstrologerChat topic={topic} astro={topicAstro} defaultOpen />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
