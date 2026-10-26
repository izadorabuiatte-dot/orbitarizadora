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
import { APP_TINT } from "@/lib/tints";

export interface DeleteEventDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export function DeleteEventDialog({ open, onOpenChange, onConfirm }: DeleteEventDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      {/* Portalled onto <body>, outside the tinted canvas, so it repeats `data-tint`. */}
      <AlertDialogContent
        data-tint={APP_TINT}
        style={{ backgroundImage: "var(--tint-gradient)" }}
        className="w-[calc(100%-2rem)] rounded-lg border-white/20 text-white"
      >
        <AlertDialogHeader>
          <AlertDialogTitle className="text-white">
            Excluir este compromisso?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-white/70">
            Ele será removido do seu planner para sempre.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white">
            Cancelar
          </AlertDialogCancel>
          {/* Red, not the white pill, so the one irreversible button never looks safe. */}
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-destructive text-destructive-foreground shadow-lg hover:bg-destructive/90"
          >
            Excluir →
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
