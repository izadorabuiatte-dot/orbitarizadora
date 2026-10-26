import { useState } from "react";
import {
  IconPlus,
  IconPrinter,
  IconClipboard,
  IconRotateClockwise,
} from "@tabler/icons-react";
import { toast } from "sonner";
import { Button } from "@/components/base/button";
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
}

/**
 * The `calc-canvas` top-bar action slot: three recessive ghost buttons — Print
 * (`window.print()`), Copy (`useCopyWeekAsText` → "Semana copiada"
 * toast), and Clear all (`useClearAll` behind an `alert-dialog`). Shown only
 * once the user has started (the welcome state has no actions).
 */
export function WeekToolbar({ weekDays, weekTitle, onAdd }: WeekToolbarProps) {
  const { copy } = useCopyWeekAsText(weekDays);
  const { clearAll } = useClearAll();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const ghost =
    "size-10 gap-2 p-0 text-white hover:bg-white/10 hover:text-white sm:h-9 sm:w-auto sm:px-3";

  const handleCopy = async () => {
    await copy(weekTitle);
    toast.success("Semana copiada");
  };

  return (
    <>
      <Button
        className="size-10 gap-2 bg-white p-0 text-[color:var(--tint-pill-text)] shadow-lg hover:bg-white/90 sm:h-9 sm:w-auto sm:px-3"
        onClick={onAdd}
        aria-label="Adicionar compromisso"
        title="Adicionar compromisso"
      >
        <IconPlus className="size-4" />
        <span className="hidden sm:inline">Adicionar</span>
      </Button>
      <Button variant="ghost" className={ghost} onClick={() => window.print()} aria-label="Imprimir semana" title="Imprimir semana">
        <IconPrinter className="size-4" />
        <span className="hidden sm:inline">Imprimir</span>
      </Button>
      <Button variant="ghost" className={ghost} onClick={handleCopy} aria-label="Copiar semana" title="Copiar semana">
        <IconClipboard className="size-4" />
        <span className="hidden sm:inline">Copiar</span>
      </Button>
      <Button
        variant="ghost"
        className={ghost}
        onClick={() => setConfirmOpen(true)}
        aria-label="Limpar planner"
        title="Limpar planner"
      >
        <IconRotateClockwise className="size-4" />
        <span className="hidden sm:inline">Limpar</span>
      </Button>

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
