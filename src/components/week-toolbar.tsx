import { useState } from "react";
import { Link } from "react-router-dom";
import {
  IconPlus,
  IconPrinter,
  IconClipboard,
  IconRotateClockwise,
  IconMenu2,
  IconUserEdit,
  IconCalendarEvent,
} from "@tabler/icons-react";
import { toast } from "sonner";
import { Button } from "@/components/base/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useClearAll, useCopyWeekAsText } from "@/lib/study-planner-store";
import type { IsoDate } from "@/lib/week-utils";

export interface WeekToolbarProps {
  weekDays: IsoDate[];
  weekTitle: string;
  /** Open the Add sheet — the always-visible way to add a study block. */
  onAdd: () => void;
  /** Open the Google Calendar sync dialog. */
  onGoogleCalendar?: () => void;
  /** Which side the dropdown opens toward. */
  side?: "top" | "right" | "bottom" | "left";
  /** Expand trigger into an icon + label button in mobile landscape. */
  expandOnLandscape?: boolean;
}

/**
 * Planner action dropdown menu grouping Add, Google Calendar sync,
 * Print, Copy, Profile edit, and Clear all actions.
 */
export function WeekToolbar({ weekDays, weekTitle, onAdd, onGoogleCalendar, side = "bottom", expandOnLandscape = false }: WeekToolbarProps) {
  const { copy } = useCopyWeekAsText(weekDays);
  const { clearAll } = useClearAll();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleCopy = async () => {
    await copy(weekTitle);
    toast.success("Semana copiada");
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className={
              expandOnLandscape
                ? "liquid-glass-pill glass-bar-btn text-white hover:text-white"
                : "liquid-glass-pill size-9 p-0 text-white hover:text-white"
            }
            aria-label="Menu de ações do planner"
            title="Menu de ações"
          >
            <IconMenu2
              className={
                expandOnLandscape
                  ? "glass-bar-btn-icon size-4 shrink-0"
                  : "size-4"
              }
            />
            {expandOnLandscape ? (
              <span className="glass-bar-btn-label">Menu</span>
            ) : null}
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          side={side}
          align="start"
          sideOffset={8}
          className="min-w-[215px] rounded-2xl border border-white/25 bg-[#120b36]/35 bg-gradient-to-br from-white/18 via-white/5 to-transparent p-1.5 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_16px_40px_-10px_rgba(0,0,0,0.45)] backdrop-blur-2xl backdrop-saturate-150"
        >
          <DropdownMenuItem
            onSelect={onAdd}
            className="cursor-pointer rounded-xl px-2.5 py-2 text-sm text-white focus:bg-white/20 focus:text-white"
          >
            <IconPlus className="size-4 text-white/90" />
            <span>Adicionar compromisso</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => window.print()}
            className="cursor-pointer rounded-xl px-2.5 py-2 text-sm text-white focus:bg-white/20 focus:text-white"
          >
            <IconPrinter className="size-4 text-white/90" />
            <span>Imprimir semana</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={handleCopy}
            className="cursor-pointer rounded-xl px-2.5 py-2 text-sm text-white focus:bg-white/20 focus:text-white"
          >
            <IconClipboard className="size-4 text-white/90" />
            <span>Copiar semana</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            asChild
            className="cursor-pointer rounded-xl px-2.5 py-2 text-sm text-white focus:bg-white/20 focus:text-white"
          >
            <Link to="/perfil">
              <IconUserEdit className="size-4 text-white/90" />
              <span>Dados de nascimento</span>
            </Link>
          </DropdownMenuItem>
          {onGoogleCalendar ? (
            <DropdownMenuItem
              onSelect={onGoogleCalendar}
              className="cursor-pointer rounded-xl px-2.5 py-2 text-sm text-cyan-200 focus:bg-white/20 focus:text-white"
            >
              <IconCalendarEvent className="size-4 text-cyan-300" />
              <span>Google Agenda</span>
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator className="my-1 bg-white/15" />
          <DropdownMenuItem
            onSelect={() => setConfirmOpen(true)}
            className="cursor-pointer rounded-xl px-2.5 py-2 text-sm text-rose-200 focus:bg-rose-500/25 focus:text-white"
          >
            <IconRotateClockwise className="size-4" />
            <span>Limpar planner</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="w-[calc(100%-2rem)] rounded-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Limpar todo o planner?</AlertDialogTitle>
            <AlertDialogDescription>
              Isso apaga todos os compromissos e provas de todas as semanas. Você recomeça com a semana vazia.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={clearAll}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Apagar tudo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// Dev-only render audit (src/wdyr.ts).
WeekToolbar.whyDidYouRender = true;
