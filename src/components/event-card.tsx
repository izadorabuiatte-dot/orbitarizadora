import { useState, type MouseEvent } from "react";
import {
  IconGripVertical,
  IconDots,
  IconPencil,
  IconTrash,
  IconFlag,
  IconCalendarCheck,
  IconClock,
  IconAlertCircle,
  IconBell,
} from "@tabler/icons-react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/base/badge";
import { EventTile } from "@/components/event-tile";
import { PlanetGlyph, planetKeyFromText } from "@/components/astro-glyphs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { cn } from "@/lib/utils";
import type { IsoDate } from "@/lib/week-utils";
import type { Event } from "@/lib/study-planner-store";

export interface EventCardProps {
  event: Event;
  /** Open the Edit sheet for this event (card click, menu Edit). */
  onEdit: (event: Event) => void;
  /** Delete this event (menu Delete). */
  onDelete: (id: string) => void;
}

/** Descriptor for one menu action — shared by the dropdown and context menu. */
interface CardAction {
  key: string;
  label: string;
  icon: typeof IconPencil;
  onSelect: () => void;
  destructive?: boolean;
}

/**
 * A compact event card (plan D). Anatomy: `EventTile` (subject icon, or the
 * study notebook for any exam — it is also the drag handle, showing the grip on
 * hover) · title, one line of notes, duration or amber "Prova" badge · [IconDots]
 * menu.
 *
 * item-component rules: one action array feeds both the [IconDots] dropdown and
 * the right-click context menu (rule 2), destructive last below a separator
 * (rule 4); while either menu is open the card carries an `outline` mark set
 * inline — never `ring-2`, which a `box-shadow` class could silently erase
 * (rule 1); a single click on the body opens the Edit sheet, skipping the drag
 * handle and the menu trigger (rule 5).
 */
export function EventCard({ event, onEdit, onDelete }: EventCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: event.id,
    data: { type: "event", date: event.date as IsoDate },
  });

  const actions: CardAction[] = [
    {
      key: "edit",
      label: "Editar",
      icon: IconPencil,
      onSelect: () => onEdit(event),
    },
    {
      key: "delete",
      label: "Excluir",
      icon: IconTrash,
      onSelect: () => onDelete(event.id),
      destructive: true,
    },
  ];

  // Bubble-phase click: open the Edit sheet unless the click landed on an
  // interactive control (drag handle, menu trigger, a menu item). (rule 5)
  const handleCardClick = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("button, a, [role='menuitem']")) return;
    onEdit(event);
  };

  return (
    <ContextMenu onOpenChange={setMenuOpen}>
      <ContextMenuTrigger asChild>
        <Card
          ref={setNodeRef}
          data-event-card
          onClick={handleCardClick}
          style={{
            transform: CSS.Transform.toString(transform),
            transition,
            // Inline outline mark — collision-proof vs `.card` box-shadow (rule 1).
            outline: menuOpen
              ? "2px solid var(--color-primary)"
              : "2px solid transparent",
            outlineOffset: "1px",
          }}
          className={cn(
            "card-glass cursor-pointer gap-0 rounded-xl border-0 p-3 text-white shadow-sm transition-all hover:bg-white/[0.04] lg:p-2.5",
            // Origin slot while the card is in the air: a dashed, empty gap —
            // so it reads as "this card was lifted out of here".
            isDragging &&
              "border-2 border-dashed border-white/25 bg-transparent shadow-none [&_*]:invisible",
          )}
        >
          {/* In the narrow 7-column week the text drops under the tile so titles keep whole words. */}
          <div className="grid grid-cols-[auto_1fr_auto] items-start gap-x-2 lg:gap-y-2">
            <button
              type="button"
              aria-label="Arraste para reordenar"
              className="group/handle relative -m-0.5 shrink-0 cursor-grab touch-none rounded-lg p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 active:cursor-grabbing"
              {...attributes}
              {...listeners}
            >
              <EventTile event={event} />
              <span
                aria-hidden
                className="absolute inset-0.5 flex items-center justify-center rounded-[7px] bg-black/65 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover/handle:opacity-100 group-focus-visible/handle:opacity-100"
              >
                <IconGripVertical className="size-4" />
              </span>
            </button>
            <div className="min-w-0 lg:col-span-3 lg:row-start-2">
              <span className="block break-words text-sm font-medium leading-5 text-white">
                {event.title}
              </span>
              {event.description ? (
                <p className="mt-0.5 truncate text-xs text-white/65">
                  {event.description}
                </p>
              ) : null}
              {event.attention ? (
                <div className="relative mt-1.5 flex items-start gap-1.5 pl-2 text-[11px] font-light leading-4 text-slate-200/85 before:absolute before:inset-y-0.5 before:left-0 before:w-px before:bg-gradient-to-b before:from-white/85 before:via-slate-200/55 before:to-transparent before:shadow-[0_0_8px_rgba(255,255,255,0.65)]">
                  <span
                    aria-hidden
                    className="flex h-4 w-3.5 shrink-0 items-center justify-center text-white/95 drop-shadow-[0_0_5px_rgba(255,255,255,0.75)]"
                  >
                    <PlanetGlyph planet={planetKeyFromText(event.attention)} className="size-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">{event.attention}</span>
                </div>
              ) : null}
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {event.isTest ? (
                  <Badge color="amber" className="bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/25">
                    <IconFlag className="size-3" />
                    Prova
                  </Badge>
                ) : null}
                {event.time ? (
                  <Badge color="gray" className="whitespace-nowrap bg-white/10 text-white/85 tabular-nums">
                    {event.time}
                  </Badge>
                ) : null}
                {event.reminderMinutes !== undefined ? (
                  <Badge
                    color="gray"
                    className="whitespace-nowrap bg-cyan-400/15 text-cyan-200 ring-1 ring-cyan-300/25"
                    title={
                      event.reminderMinutes === 0
                        ? "Lembrete na hora do compromisso"
                        : `Lembrete ${event.reminderMinutes} min antes`
                    }
                  >
                    <IconBell className="size-3" />
                    {event.reminderMinutes === 0 ? "Na hora" : `${event.reminderMinutes}m`}
                  </Badge>
                ) : null}
              </div>
            </div>
            <div className="-mr-1 flex items-center gap-1 lg:col-start-3 lg:row-start-1">
              {(() => {
                const syncState: "synced" | "error" | "pending" =
                  event.googleSyncStatus === "error"
                    ? "error"
                    : event.googleEventId || event.googleSyncStatus === "synced"
                      ? "synced"
                      : "pending";

                const statusMeta = {
                  synced: {
                    label: "Sincronizado com o Google Agenda",
                    dot: "bg-emerald-400 shadow-[0_0_8px_2px_rgba(52,211,153,0.75)]",
                    iconColor: "text-emerald-300",
                    Icon: IconCalendarCheck,
                  },
                  pending: {
                    label: "Pendente de sincronização com o Google Agenda",
                    dot: "bg-amber-400 shadow-[0_0_8px_2px_rgba(251,191,36,0.65)]",
                    iconColor: "text-amber-300/85",
                    Icon: IconClock,
                  },
                  error: {
                    label: event.googleSyncError
                      ? `Erro de sincronização: ${event.googleSyncError}`
                      : "Erro na sincronização com o Google Agenda",
                    dot: "bg-rose-400 shadow-[0_0_8px_2px_rgba(251,113,133,0.85)] animate-pulse",
                    iconColor: "text-rose-300",
                    Icon: IconAlertCircle,
                  },
                }[syncState];

                return (
                  <span
                    title={statusMeta.label}
                    aria-label={statusMeta.label}
                    className="group/sync relative inline-flex h-5 items-center gap-1 rounded-md px-1"
                  >
                    <span aria-hidden className={cn("size-1.5 rounded-full", statusMeta.dot)} />
                    <statusMeta.Icon className={cn("size-3.5", statusMeta.iconColor)} stroke={1.9} />
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute right-0 bottom-full z-50 mb-1.5 hidden w-max max-w-[200px] rounded-lg border border-white/20 bg-[#120b36]/95 px-2 py-1 text-[11px] font-medium leading-tight text-white shadow-xl backdrop-blur-md group-hover/sync:block"
                    >
                      {statusMeta.label}
                    </span>
                  </span>
                );
              })()}
              <DropdownMenu onOpenChange={setMenuOpen}>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Ações"
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-white/60 hover:bg-white/10 hover:text-white lg:size-6"
                  >
                    <IconDots className="size-4" />
                  </button>
                </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-36">
                {actions.map((action, i) => (
                  <div key={action.key}>
                    {action.destructive && i > 0 ? (
                      <DropdownMenuSeparator />
                    ) : null}
                    <DropdownMenuItem
                      className={cn(
                        action.destructive &&
                          "text-destructive focus:text-destructive",
                      )}
                      onSelect={action.onSelect}
                    >
                      <action.icon className="size-4" />
                      {action.label}
                    </DropdownMenuItem>
                  </div>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            </div>
          </div>
        </Card>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-36">
        {actions.map((action, i) => (
          <div key={action.key}>
            {action.destructive && i > 0 ? <ContextMenuSeparator /> : null}
            <ContextMenuItem
              className={cn(
                "gap-2",
                action.destructive &&
                  "text-destructive focus:text-destructive",
              )}
              onSelect={action.onSelect}
            >
              <action.icon className="size-4" />
              {action.label}
            </ContextMenuItem>
          </div>
        ))}
      </ContextMenuContent>
    </ContextMenu>
  );
}

// Dev-only render audit (src/wdyr.ts).
EventCard.whyDidYouRender = true;
