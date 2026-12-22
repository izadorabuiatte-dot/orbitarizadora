import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Button } from "@/components/base/button";
import { DeleteEventDialog } from "@/components/delete-event-dialog";
import { EventTile } from "@/components/event-tile";
import { formatDayHeader, formatDayLong, type IsoDate } from "@/lib/week-utils";
import {
  CUSTOM_ICONS,
  CUSTOM_COLORS,
  type CustomIconDef,
} from "@/lib/subjects";
import {
  useCreateEvent,
  useUpdateEvent,
  useDeleteEvent,
  useStudyPlannerStore,
  type Event,
} from "@/lib/study-planner-store";
import { AstrologerChat } from "@/components/astrologer-chat";
import { IconBell, IconCheck, IconPalette, IconRefresh, IconSparkles } from "@tabler/icons-react";
import { cn } from "@/lib/utils";
import type { DayAstro } from "@/lib/use-astro";
import { generateCommitmentTip } from "@/lib/transit-tips";
import { PlanetGlyph, planetKeyFromText } from "@/components/astro-glyphs";

type IconCategory = "all" | "astral" | "estudos" | "rotina" | "lazer";

export interface EventSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** "add" → create for `date`; "edit" → patch `event`. */
  mode: "add" | "edit";
  /** Target day (add mode) — anchors the sheet title and the created event. */
  date: IsoDate;
  /** The viewed week, offered as day chips in add mode. */
  weekDays: IsoDate[];
  /** The event being edited (edit mode). */
  event?: Event;
  /** User's individual transits per day for targeted commitment tips. */
  astroByDay?: Record<IsoDate, DayAstro>;
}

/**
 * The Add / Edit Event sheet with custom icon selection area.
 * Slides in from the right so the week grid stays visible behind it.
 * Provides custom icon and color picking with live preview.
 */
export function EventSheet({
  open,
  onOpenChange,
  mode,
  date,
  weekDays,
  event,
  astroByDay,
}: EventSheetProps) {
  const { mutate: createEvent } = useCreateEvent();
  const { mutate: updateEvent } = useUpdateEvent();
  const { mutate: deleteEvent } = useDeleteEvent();
  const { events: allEvents } = useStudyPlannerStore();

  const [day, setDay] = useState<IsoDate>(date);
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const [description, setDescription] = useState("");
  const [attention, setAttention] = useState("");
  const [attentionManual, setAttentionManual] = useState(false);
  const [isTest, setIsTest] = useState(false);
  const [customIcon, setCustomIcon] = useState<string | undefined>(event?.customIcon);
  const [customColor, setCustomColor] = useState<string | undefined>(event?.customColor);
  const [reminderMinutes, setReminderMinutes] = useState<number | undefined>(event?.reminderMinutes);
  const [iconCategory, setIconCategory] = useState<IconCategory>("all");
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Reset the form to the event's values (or blank) whenever the sheet opens.
  useEffect(() => {
    if (!open) return;
    setDay(date);
    setTitle(event?.title ?? "");
    setTime(event?.time ?? "");
    setDescription(event?.description ?? "");
    setAttention(event?.attention ?? "");
    setAttentionManual(Boolean(event?.attention));
    setIsTest(event?.isTest ?? false);
    setCustomIcon(event?.customIcon);
    setCustomColor(event?.customColor);
    setReminderMinutes(event?.reminderMinutes);
    setIconCategory("all");
    setError(null);
  }, [open, event, date]);

  const autoTip = useMemo(
    () => generateCommitmentTip(title, isTest, astroByDay?.[day]),
    [title, isTest, astroByDay, day],
  );

  const dayEvents = useMemo(
    () => allEvents.filter((e) => e.date === day && e.id !== event?.id),
    [allEvents, day, event?.id],
  );

  useEffect(() => {
    if (!open || attentionManual) return;
    setAttention(autoTip ?? "");
  }, [open, attentionManual, autoTip]);

  const filteredIcons = useMemo<CustomIconDef[]>(() => {
    if (iconCategory === "all") return CUSTOM_ICONS;
    return CUSTOM_ICONS.filter((item) => item.category === iconCategory);
  }, [iconCategory]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Dê um título ao compromisso.");
      return;
    }

    const finalAttention = attention.trim() || undefined;

    if (mode === "edit" && event) {
      updateEvent(event.id, {
        title: trimmedTitle,
        description: description.trim() || undefined,
        attention: finalAttention,
        time: time || undefined,
        durationMinutes: 0,
        isTest,
        customIcon: customIcon || undefined,
        customColor: customColor || undefined,
        reminderMinutes,
      });
    } else {
      createEvent({
        date: day,
        title: trimmedTitle,
        description: description.trim() || undefined,
        attention: finalAttention,
        time: time || undefined,
        durationMinutes: 0,
        isTest,
        customIcon: customIcon || undefined,
        customColor: customColor || undefined,
        reminderMinutes,
      });
    }
    onOpenChange(false);
  };

  const handleDelete = () => {
    if (event) deleteEvent(event.id);
    setConfirmOpen(false);
    onOpenChange(false);
  };

  const sheetTitle =
    mode === "edit"
      ? "Editar compromisso"
      : `Novo compromisso — ${formatDayLong(day)}`;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className="flex h-dvh w-full flex-col gap-0 overflow-hidden border-l border-white/25 bg-[#120b36]/45 bg-gradient-to-br from-white/18 via-white/5 to-transparent px-4 text-white shadow-[inset_1px_0_0_rgba(255,255,255,0.28),-20px_0_50px_-12px_rgba(0,0,0,0.6)] backdrop-blur-2xl backdrop-saturate-150 sm:max-w-lg sm:px-6 [&>button]:text-white/75 [&>button]:hover:text-white"
      >
        <SheetHeader>
          <SheetTitle className="type-h3 text-balance text-white">
            {sheetTitle}
          </SheetTitle>
        </SheetHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto py-5 pr-1"
        >
          {mode === "add" ? (
            <div className="flex flex-col gap-2">
              <span id="event-day-label" className="text-sm font-medium text-white/80">
                Dia
              </span>
              <ToggleGroup
                type="single"
                value={day}
                aria-labelledby="event-day-label"
                onValueChange={(v) => {
                  if (v) setDay(v as IsoDate);
                }}
                className="flex-wrap justify-start gap-2"
              >
                {weekDays.map((d) => (
                  <ToggleGroupItem
                    key={d}
                    value={d}
                    aria-label={formatDayLong(d)}
                    className="rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white data-[state=on]:bg-white data-[state=on]:text-[color:var(--tint-pill-text)]"
                  >
                    {formatDayHeader(d)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
          ) : null}

          <div className="flex flex-col gap-2">
            <label htmlFor="event-title" className="text-sm font-medium text-white/80">
              Título
            </label>
            <Input
              id="event-title"
              maxLength={200}
              value={title}
              autoFocus
              placeholder="ex.: Revisão de física, consulta, meditação…"
              className="field-tonal h-11 focus-visible:ring-0 focus-visible:ring-offset-0"
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
            />
          </div>

          {/* Área de Personalização de Ícone e Estilo */}
          <div className="flex flex-col gap-3 rounded-2xl border border-white/15 bg-white/10 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <IconPalette className="size-4 text-white/85" />
                <span className="text-sm font-semibold text-white">Personalizar Ícone</span>
              </div>
              {customIcon || customColor ? (
                <button
                  type="button"
                  onClick={() => {
                    setCustomIcon(undefined);
                    setCustomColor(undefined);
                  }}
                  className="text-xs text-white/70 hover:text-white underline"
                >
                  Restaurar automático
                </button>
              ) : (
                <span className="text-xs text-white/60">Modo automático</span>
              )}
            </div>

            {/* Live Preview Card */}
            <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.15)] backdrop-blur-md">
              <EventTile
                event={{
                  title: title || "Título do compromisso",
                  isTest,
                  customIcon,
                  customColor,
                }}
                className="size-8"
              />
              <div className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-white">
                  {title || "Pré-visualização do card"}
                </span>
                <span className="block text-[11px] text-white/60">
                  {customIcon
                    ? `Ícone: ${CUSTOM_ICONS.find((i) => i.id === customIcon)?.label ?? customIcon}`
                    : "Automático pelo título"}
                  {customColor
                    ? ` · Cor: ${CUSTOM_COLORS.find((c) => c.id === customColor)?.label ?? customColor}`
                    : ""}
                </span>
              </div>
            </div>

            {/* Categorias */}
            <div className="flex flex-wrap gap-1">
              {[
                { id: "all", label: "Todos" },
                { id: "astral", label: "Astros" },
                { id: "estudos", label: "Estudos" },
                { id: "rotina", label: "Rotina" },
                { id: "lazer", label: "Lazer" },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setIconCategory(cat.id as IconCategory)}
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-xs transition-colors",
                    iconCategory === cat.id
                      ? "bg-white text-[color:var(--tint-pill-text)] font-semibold shadow-sm"
                      : "bg-white/10 text-white/75 hover:bg-white/20"
                  )}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Grade de Ícones Selecionáveis */}
            <div className="grid grid-cols-6 sm:grid-cols-7 gap-1.5 max-h-44 overflow-y-auto pr-1 py-1 [scrollbar-width:thin]">
              <button
                type="button"
                onClick={() => setCustomIcon(undefined)}
                title="Automático (reconhecimento por palavras-chave no título)"
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-xl p-1.5 transition-all text-xs border",
                  !customIcon
                    ? "bg-white text-[color:var(--tint-pill-text)] border-white shadow-sm font-semibold scale-102"
                    : "bg-white/5 border-white/10 text-white/70 hover:bg-white/15 hover:text-white"
                )}
              >
                <IconSparkles className="size-4" />
                <span className="text-[9px] truncate max-w-full">Auto</span>
              </button>

              {filteredIcons.map((item) => {
                const IconComponent = item.icon;
                const isSelected = customIcon === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setCustomIcon(item.id);
                      if (!customColor && item.defaultColor) {
                        setCustomColor(item.defaultColor);
                      }
                    }}
                    title={item.label}
                    className={cn(
                      "flex flex-col items-center justify-center gap-1 rounded-xl p-1.5 transition-all text-xs border",
                      isSelected
                        ? "bg-white/30 border-white text-white shadow-[0_0_12px_rgba(255,255,255,0.4)] scale-105 font-medium"
                        : "bg-white/5 border-white/10 text-white/75 hover:bg-white/15 hover:text-white"
                    )}
                  >
                    <IconComponent className="size-4" stroke={1.75} />
                    <span className="text-[9px] truncate max-w-full">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Paleta de Cores */}
            <div className="flex flex-col gap-1.5 pt-1 border-t border-white/10">
              <span className="text-xs text-white/75 font-medium">Cor do ícone</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {CUSTOM_COLORS.map((c) => {
                  const isSelected = customColor === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCustomColor(c.id)}
                      title={c.label}
                      className={cn(
                        "size-6 rounded-full transition-all border border-white/30 flex items-center justify-center",
                        c.previewBg,
                        isSelected ? "ring-2 ring-white scale-110 shadow-sm" : "opacity-75 hover:opacity-100 hover:scale-105"
                      )}
                    >
                      {isSelected ? <IconCheck className="size-3 text-white drop-shadow" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-2">
              <label htmlFor="event-time" className="text-sm font-medium text-white/80">
                Horário <span className="text-white/55">(opcional)</span>
              </label>
              <Input
                id="event-time"
                type="time"
                value={time}
                className="field-tonal h-11 w-full focus-visible:ring-0 focus-visible:ring-offset-0"
                onChange={(e) => setTime(e.target.value)}
              />
            </div>

            <div className="flex min-w-0 flex-col gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-white/80">
                <IconBell className="size-3.5 text-cyan-300" />
                <span>Lembrete</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: "Sem", value: undefined },
                  { label: "Na hora", value: 0 },
                  { label: "15m", value: 15 },
                  { label: "30m", value: 30 },
                  { label: "1h", value: 60 },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setReminderMinutes(opt.value)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                      reminderMinutes === opt.value
                        ? "border-white bg-white text-[color:var(--tint-pill-text)]"
                        : "border-white/20 bg-white/10 text-white/80 hover:bg-white/20",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="event-description" className="text-sm font-medium text-white/80">
              Observações <span className="text-white/55">(opcional)</span>
            </label>
            <Textarea
              id="event-description"
              maxLength={2000}
              value={description}
              placeholder="Notas, pontos de atenção…"
              className="field-tonal min-h-20 focus-visible:ring-0 focus-visible:ring-offset-0"
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="relative flex flex-col gap-2 rounded-2xl border border-white/15 bg-white/10 p-3.5 pl-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-xl before:absolute before:left-2 before:top-3.5 before:bottom-3.5 before:w-px before:rounded-full before:bg-gradient-to-b before:from-slate-300/15 before:via-slate-100/80 before:to-slate-300/15 before:shadow-[0_0_8px_rgba(226,232,240,0.45)]">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="event-attention" className="inline-flex items-center gap-1.5 text-sm font-medium text-white/95">
                <PlanetGlyph planet={planetKeyFromText(attention || autoTip || "Lua")} className="size-4 text-slate-200 drop-shadow-[0_0_6px_rgba(226,232,240,0.45)]" />
                <span>Dica pelos trânsitos do dia</span>
              </label>
              {autoTip ? (
                <button
                  type="button"
                  onClick={() => {
                    setAttention(autoTip);
                    setAttentionManual(false);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-white/75 hover:text-white"
                  title="Atualizar dica com base no título e trânsitos"
                >
                  <IconRefresh className="size-3.5" />
                  <span>Atualizar</span>
                </button>
              ) : null}
            </div>
            <Textarea
              id="event-attention"
              maxLength={300}
              value={attention}
              placeholder="Dica rápida gerada pelos trânsitos individuais…"
              className="field-tonal min-h-16 text-xs leading-relaxed focus-visible:ring-0 focus-visible:ring-offset-0"
              onChange={(e) => {
                setAttention(e.target.value);
                setAttentionManual(true);
              }}
            />
          </div>

          <AstrologerChat
            title={title}
            date={day}
            time={time}
            isTest={isTest}
            description={description}
            astro={astroByDay?.[day]}
            dayEvents={dayEvents}
            onApplyTip={(tip) => {
              setAttention(tip);
              setAttentionManual(true);
            }}
          />

          {error ? (
            <p className="text-sm font-medium text-rose-200" role="alert">
              {error}
            </p>
          ) : null}

          {mode === "edit" ? (
            <div className="flex flex-col gap-4">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setConfirmOpen(true)}
                className="self-start px-0 text-rose-200 hover:bg-transparent hover:text-rose-100"
              >
                Excluir compromisso
              </Button>
            </div>
          ) : null}

          <SheetFooter className="mt-auto flex-col-reverse gap-2 sm:flex-row sm:justify-start">
            <Button
              type="submit"
              className="w-full bg-white text-[color:var(--tint-pill-text)] shadow-lg hover:bg-white/90 sm:w-auto"
            >
              Salvar
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="w-full bg-white/10 text-white hover:bg-white/20 hover:text-white sm:w-auto"
            >
              Cancelar
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>

      <DeleteEventDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={handleDelete}
      />
    </Sheet>
  );
}
