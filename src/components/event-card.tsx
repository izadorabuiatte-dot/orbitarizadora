import { useState, type MouseEvent } from "react";
import {
  IconGripVertical,
  IconDots,
  IconPencil,
  IconTrash,
  IconFlag,
} from "@tabler/icons-react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/base/badge";
import { EventTile } from "@/components/event-tile";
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
import { formatDayTotal, type IsoDate } from "@/lib/week-utils";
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
 * A compact event card (plan D). Anatomy: `EventTile` (subject icon, or a
 * calendar page for a test — it is also the drag handle, showing the grip on
 * hover) · title, one line of notes, duration or amber "Test" badge · [IconDots]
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
            "card-glass cursor-pointer gap-0 rounded-xl border-0 p-3 shadow-sm transition-shadow hover:shadow-md lg:p-2.5",
            // Origin slot while the card is in the air: a dashed, empty gap —
            // so it reads as "this card was lifted out of here".
            isDragging &&
              "border-2 border-dashed border-muted-foreground/40 bg-transparent shadow-none [&_*]:invisible",
          )}
        >
          {/* In the narrow 7-column week the text drops under the tile so titles keep whole words. */}
          <div className="grid grid-cols-[auto_1fr_auto] items-start gap-x-2 lg:gap-y-2">
            <button
              type="button"
              aria-label="Arraste para reordenar"
              className="group/handle relative -m-0.5 shrink-0 cursor-grab touch-none rounded-lg p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary active:cursor-grabbing"
              {...attributes}
              {...listeners}
            >
              <EventTile event={event} />
              <span
                aria-hidden
                className="absolute inset-0.5 flex items-center justify-center rounded-[7px] bg-white/90 text-muted-foreground opacity-0 transition-opacity group-hover/handle:opacity-100 group-focus-visible/handle:opacity-100"
              >
                <IconGripVertical className="size-4" />
              </span>
            </button>
            <div className="min-w-0 lg:col-span-3 lg:row-start-2">
              <span className="block break-words text-sm font-medium leading-5 text-foreground">
                {event.title}
              </span>
              {event.description ? (
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {event.description}
                </p>
              ) : null}
              {event.attention ? (
                <p className="mt-1 rounded-md bg-amber-100/80 px-1.5 py-1 text-[11px] font-medium leading-4 text-amber-900">
                  ⚠ {event.attention}
                </p>
              ) : null}
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {event.isTest ? (
                  <Badge color="amber">
                    <IconFlag className="size-3" />
                    Prova
                  </Badge>
                ) : null}
                {event.time ? (
                  <Badge color="gray" className="whitespace-nowrap tabular-nums">
                    {event.time}
                  </Badge>
                ) : null}
              </div>
            </div>
            <DropdownMenu onOpenChange={setMenuOpen}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Ações"
                  className="-mr-1 inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground lg:col-start-3 lg:row-start-1 lg:size-6"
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
