import { useEffect, useState, type FormEvent } from "react";
import { IconFlag } from "@tabler/icons-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Button } from "@/components/base/button";
import { DeleteEventDialog } from "@/components/delete-event-dialog";
import { APP_TINT } from "@/lib/tints";
import { formatDayHeader, formatDayLong, type IsoDate } from "@/lib/week-utils";
import {
  useCreateEvent,
  useUpdateEvent,
  useDeleteEvent,
  type Event,
} from "@/lib/study-planner-store";

const DURATION_CHIPS = ["15", "20", "30", "45", "60"];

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
}

/**
 * The Add / Edit Event sheet (screenboard). Slides in from the right so the week
 * grid stays visible behind it. Title input, a duration `toggle-group` (15 / 20
 * / 30 / 45 / 60) paired with a number input, description `textarea`, and a test
 * `switch`. Edit mode adds a destructive "Delete event" button gated behind an
 * `alert-dialog`. Wires `useCreateEvent` / `useUpdateEvent` / `useDeleteEvent`.
 */
export function EventSheet({
  open,
  onOpenChange,
  mode,
  date,
  weekDays,
  event,
}: EventSheetProps) {
  const { mutate: createEvent } = useCreateEvent();
  const { mutate: updateEvent } = useUpdateEvent();
  const { mutate: deleteEvent } = useDeleteEvent();

  const [day, setDay] = useState<IsoDate>(date);
  const [title, setTitle] = useState("");
  const [duration, setDuration] = useState("");
  const [description, setDescription] = useState("");
  const [isTest, setIsTest] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Reset the form to the event's values (or blank) whenever the sheet opens.
  // Valid useEffect: syncing local form state with the external open/event props.
  useEffect(() => {
    if (!open) return;
    setDay(date);
    setTitle(event?.title ?? "");
    setDuration(
      event && event.durationMinutes > 0 ? String(event.durationMinutes) : "",
    );
    setDescription(event?.description ?? "");
    setIsTest(event?.isTest ?? false);
    setError(null);
  }, [open, event, date]);

  const chipValue = DURATION_CHIPS.includes(duration) ? duration : "";

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Dê um título ao compromisso.");
      return;
    }
    const minutes = Number(duration) || 0;
    if (!isTest && minutes <= 0) {
      setError("Informe a duração em minutos.");
      return;
    }

    if (mode === "edit" && event) {
      updateEvent(event.id, {
        title: trimmedTitle,
        description: description.trim() || undefined,
        durationMinutes: minutes,
        isTest,
      });
    } else {
      createEvent({
        date: day,
        title: trimmedTitle,
        description: description.trim() || undefined,
        durationMinutes: minutes,
        isTest,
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
      {/* `data-tint` has to be repeated here: the sheet is portalled onto
          `<body>`, outside the tinted canvas, so without it the tint variables
          fall back to the default green and `--color-primary` stays the base
          purple. See APP_TINT in lib/tints.ts. */}
      <SheetContent
        data-tint={APP_TINT}
        style={{ backgroundImage: "var(--tint-gradient)" }}
        className="flex h-dvh w-full flex-col gap-0 overflow-hidden border-l border-white/20 px-4 text-white sm:max-w-md sm:px-6 [&>button]:text-white/70 [&>button]:hover:text-white"
      >
        <SheetHeader>
          <SheetTitle className="type-h3 text-balance text-white">
            {sheetTitle}
          </SheetTitle>
        </SheetHeader>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto py-6"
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
            {/* `field-tonal` is the style pack's field treatment for a colored
                canvas — white at 14% with a white focus glow. `ring-0` drops
                shadcn's own focus ring, which would draw in the base purple. */}
            <Input
              id="event-title"
              maxLength={200}
              value={title}
              autoFocus
              placeholder="ex.: Prova de matemática, consulta…"
              className="field-tonal h-11 focus-visible:ring-0 focus-visible:ring-offset-0"
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="event-duration" className="text-sm font-medium text-white/80">
              Duração
            </label>
            {/* Unselected chips are a tonal pill; the selected one inverts to
                solid white with the tint as its text. That is the guidelines'
                rule for options on a colored screen, and the same treatment the
                primary button uses. */}
            <ToggleGroup
              type="single"
              value={chipValue}
              onValueChange={(v) => {
                if (v) {
                  setDuration(v);
                  if (error) setError(null);
                }
              }}
              className="flex-wrap justify-start gap-2"
            >
              {DURATION_CHIPS.map((chip) => (
                <ToggleGroupItem
                  key={chip}
                  value={chip}
                  aria-label={`${chip} minutos`}
                  className="rounded-full border border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white data-[state=on]:bg-white data-[state=on]:text-[color:var(--tint-pill-text)]"
                >
                  {chip}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            {/* "minutes" sits beside the field, not stranded on its own line
                under it, so the number and its unit read as one thing. */}
            <div className="flex items-center gap-3">
              <Input
                id="event-duration"
                type="number"
                min={0}
                max={1440}
                inputMode="numeric"
                value={duration}
                className="field-tonal h-11 w-28 focus-visible:ring-0 focus-visible:ring-offset-0"
                onChange={(e) => {
                  setDuration(e.target.value);
                  if (error) setError(null);
                }}
              />
              <span className="text-sm text-white/70">minutos</span>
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
              className="field-tonal min-h-24 focus-visible:ring-0 focus-visible:ring-offset-0"
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {/* The same frosted panel the day columns use, so a row inside the
              sheet belongs to the same family as the cards behind it. */}
          <div className="card-tonal flex items-center justify-between rounded-2xl px-4 py-3">
            <span className="flex items-center gap-2 text-sm font-medium">
              <IconFlag className="size-4" />
              É uma prova
            </span>
            <Switch
              checked={isTest}
              onCheckedChange={setIsTest}
              className="data-[state=unchecked]:bg-white/25 data-[state=checked]:bg-white [&>span]:data-[state=checked]:bg-[color:var(--tint-pill-text)]"
            />
          </div>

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

          {/* Primary is the inverted pill the guidelines ask for on a colored
              screen — solid white, tint-coloured text, a soft lift. The same
              button the welcome screen's "Start planning" uses, so the app has
              one primary treatment rather than two. */}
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
