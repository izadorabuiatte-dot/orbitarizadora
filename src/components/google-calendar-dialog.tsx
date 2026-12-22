import { useCallback, useEffect, useMemo, useState } from "react";
import {
  IconCalendarEvent,
  IconCheck,
  IconDownload,
  IconRefresh,
  IconTrash,
  IconUpload,
} from "@tabler/icons-react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Button } from "@/components/base/button";
import { useAuth } from "@/lib/auth";
import {
  createGoogleCalendarEvent,
  deleteGoogleCalendarEvent,
  fetchGoogleCalendarEvents,
  gcalEventDate,
  gcalEventToPlannerInput,
  GoogleCalendarAuthError,
  type GoogleCalendarEvent,
} from "@/lib/google-calendar";
import {
  useCreateEvent,
  useStudyPlannerStore,
  useUpdateEvent,
} from "@/lib/study-planner-store";
import type { IsoDate } from "@/lib/week-utils";

export interface GoogleCalendarDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  startDate: IsoDate;
  endDate: IsoDate;
  rangeLabel: string;
  onEventsUpdated?: (events: GoogleCalendarEvent[]) => void;
}

export function GoogleCalendarDialog({
  open,
  onOpenChange,
  startDate,
  endDate,
  rangeLabel,
  onEventsUpdated,
}: GoogleCalendarDialogProps) {
  const { calendarToken, connectGoogleCalendar, disconnectGoogleCalendar } = useAuth();
  const { events: plannerEvents } = useStudyPlannerStore();
  const { mutate: createPlannerEvent } = useCreateEvent();
  const { mutate: updatePlannerEvent } = useUpdateEvent();

  const [gcalEvents, setGcalEvents] = useState<GoogleCalendarEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [confirmExportOpen, setConfirmExportOpen] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<GoogleCalendarEvent | null>(null);

  const loadEvents = useCallback(async () => {
    if (!calendarToken) return;
    setLoading(true);
    try {
      const items = await fetchGoogleCalendarEvents(calendarToken, startDate, endDate);
      setGcalEvents(items);
      onEventsUpdated?.(items);
    } catch (err) {
      if (err instanceof GoogleCalendarAuthError) {
        disconnectGoogleCalendar();
        toast.error("Autorize novamente o acesso ao Google Agenda.");
      } else {
        toast.error("Não foi possível carregar os eventos do Google Agenda.");
      }
    } finally {
      setLoading(false);
    }
  }, [calendarToken, startDate, endDate, disconnectGoogleCalendar, onEventsUpdated]);

  useEffect(() => {
    if (open && calendarToken) {
      void loadEvents();
    }
  }, [open, calendarToken, loadEvents]);

  const importedIds = useMemo(
    () => new Set(plannerEvents.map((e) => e.googleEventId).filter(Boolean) as string[]),
    [plannerEvents],
  );

  const exportableEvents = useMemo(
    () =>
      plannerEvents.filter(
        (e) => e.date >= startDate && e.date <= endDate && !e.googleEventId,
      ),
    [plannerEvents, startDate, endDate],
  );

  const newGcalEvents = useMemo(
    () => gcalEvents.filter((ev) => !importedIds.has(ev.id)),
    [gcalEvents, importedIds],
  );

  const handleConnect = async () => {
    setBusyAction(true);
    try {
      const token = await connectGoogleCalendar();
      if (token) {
        toast.success("Google Agenda conectado!");
      } else {
        toast.error("Não foi possível obter acesso ao Google Agenda.");
      }
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code !== "auth/popup-closed-by-user" && code !== "auth/cancelled-popup-request") {
        toast.error("Falha ao conectar com o Google Agenda.");
      }
    } finally {
      setBusyAction(false);
    }
  };

  const handleImportOne = (ev: GoogleCalendarEvent) => {
    if (importedIds.has(ev.id)) return;
    const input = gcalEventToPlannerInput(ev);
    if (!input) return;
    createPlannerEvent(input);
    toast.success(`"${input.title}" importado para o planner.`);
  };

  const handleImportAll = () => {
    let count = 0;
    for (const ev of newGcalEvents) {
      const input = gcalEventToPlannerInput(ev);
      if (input) {
        createPlannerEvent(input);
        count++;
      }
    }
    if (count > 0) {
      toast.success(`${count} ${count === 1 ? "evento importado" : "eventos importados"} para o planner.`);
    }
  };

  const executeExport = async () => {
    if (!calendarToken) return;
    setConfirmExportOpen(false);
    setBusyAction(true);
    let exported = 0;
    let failed = 0;
    try {
      for (const ev of exportableEvents) {
        try {
          const created = await createGoogleCalendarEvent(calendarToken, {
            title: ev.title,
            date: ev.date,
            time: ev.time,
            durationMinutes: ev.durationMinutes,
            description: ev.description,
            attention: ev.attention,
          });
          updatePlannerEvent(ev.id, {
            googleEventId: created.id,
            googleSyncStatus: "synced",
            googleSyncError: undefined,
          });
          exported++;
        } catch (err) {
          if (err instanceof GoogleCalendarAuthError) {
            updatePlannerEvent(ev.id, {
              googleSyncStatus: "error",
              googleSyncError: "Sessão do Google Agenda expirada.",
            });
            throw err;
          }
          updatePlannerEvent(ev.id, {
            googleSyncStatus: "error",
            googleSyncError: err instanceof Error ? err.message.slice(0, 120) : "Falha ao sincronizar",
          });
          failed++;
        }
      }
      if (exported > 0) {
        toast.success(
          `${exported} ${exported === 1 ? "compromisso enviado" : "compromissos enviados"} para o Google Agenda.`,
        );
      }
      if (failed > 0) {
        toast.error(`${failed} ${failed === 1 ? "compromisso falhou" : "compromissos falharam"} ao sincronizar.`);
      }
      await loadEvents();
    } catch (err) {
      if (err instanceof GoogleCalendarAuthError) {
        disconnectGoogleCalendar();
        toast.error("Sessão expirada. Conecte o Google Agenda novamente.");
      } else {
        toast.error("Erro ao enviar compromissos para o Google Agenda.");
      }
    } finally {
      setBusyAction(false);
    }
  };

  const executeDeleteGcalEvent = async () => {
    if (!calendarToken || !eventToDelete) return;
    const target = eventToDelete;
    setEventToDelete(null);
    setBusyAction(true);
    try {
      await deleteGoogleCalendarEvent(calendarToken, target.id);
      setGcalEvents((prev) => {
        const next = prev.filter((item) => item.id !== target.id);
        onEventsUpdated?.(next);
        return next;
      });
      toast.success("Evento removido do Google Agenda.");
    } catch (err) {
      if (err instanceof GoogleCalendarAuthError) {
        disconnectGoogleCalendar();
        toast.error("Sessão expirada. Conecte o Google Agenda novamente.");
      } else {
        toast.error("Não foi possível remover o evento do Google Agenda.");
      }
    } finally {
      setBusyAction(false);
    }
  };

  const formatEventWhen = (ev: GoogleCalendarEvent) => {
    const d = gcalEventDate(ev);
    const dayLabel = d ? format(parseISO(d), "EEE, d MMM", { locale: ptBR }) : "";
    if (ev.start?.dateTime) {
      const start = new Date(ev.start.dateTime);
      return `${dayLabel} · ${format(start, "HH:mm")}`;
    }
    return `${dayLabel} · Dia inteiro`;
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg rounded-3xl border border-white/25 bg-[#120b36]/80 bg-gradient-to-br from-white/15 via-white/5 to-transparent text-white shadow-[0_24px_60px_-15px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.28)] backdrop-blur-2xl backdrop-saturate-150">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-semibold text-white">
              <IconCalendarEvent className="size-5 text-cyan-300" />
              <span>Google Agenda</span>
            </DialogTitle>
            <DialogDescription className="text-white/70">
              Sincronize seus compromissos de {rangeLabel} com o seu Google Agenda.
            </DialogDescription>
          </DialogHeader>

          {!calendarToken ? (
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-white/15 bg-white/5 p-6 text-center">
              <p className="text-sm text-white/80">
                Conecte sua conta Google para importar eventos do seu calendário ou enviar seus estudos do Órbita.
              </p>
              <Button
                type="button"
                disabled={busyAction}
                onClick={handleConnect}
                className="h-11 gap-2.5 rounded-2xl bg-white px-5 font-medium text-[color:var(--tint-pill-text)] shadow-lg hover:bg-white/90"
              >
                <svg className="size-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                {busyAction ? "Conectando..." : "Conectar Google Agenda"}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/15 bg-white/5 p-3">
                <div className="text-xs text-white/80">
                  {exportableEvents.length > 0 ? (
                    <span>
                      <strong>{exportableEvents.length}</strong>{" "}
                      {exportableEvents.length === 1 ? "compromisso novo" : "compromissos novos"} no Órbita para enviar
                    </span>
                  ) : (
                    <span>Todos os compromissos deste período já estão sincronizados.</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={loading || busyAction}
                    onClick={() => void loadEvents()}
                    className="h-8 border border-white/20 bg-white/10 px-2.5 text-xs text-white hover:bg-white/20 hover:text-white"
                    title="Atualizar eventos"
                  >
                    <IconRefresh className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={exportableEvents.length === 0 || busyAction}
                    onClick={() => setConfirmExportOpen(true)}
                    className="h-8 gap-1.5 rounded-xl bg-white px-3 text-xs font-medium text-[color:var(--tint-pill-text)] hover:bg-white/90 disabled:opacity-50"
                  >
                    <IconUpload className="size-3.5" />
                    <span>Enviar ao Google</span>
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <h3 className="text-xs font-medium uppercase tracking-wider text-white/60">
                  Eventos no Google Agenda ({gcalEvents.length})
                </h3>
                {newGcalEvents.length > 0 ? (
                  <button
                    type="button"
                    onClick={handleImportAll}
                    className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200"
                  >
                    <IconDownload className="size-3.5" />
                    Importar todos ({newGcalEvents.length})
                  </button>
                ) : null}
              </div>

              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {loading ? (
                  <p className="py-6 text-center text-sm text-white/60">Carregando eventos...</p>
                ) : gcalEvents.length === 0 ? (
                  <p className="py-6 text-center text-sm text-white/60">
                    Nenhum evento encontrado no Google Agenda para este período.
                  </p>
                ) : (
                  gcalEvents.map((ev) => {
                    const alreadyImported = importedIds.has(ev.id);
                    return (
                      <div
                        key={ev.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/5 px-3.5 py-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-white">
                            {ev.summary || "Sem título"}
                          </p>
                          <p className="truncate text-xs capitalize text-white/60">
                            {formatEventWhen(ev)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {alreadyImported ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-2.5 py-1 text-[11px] font-medium text-emerald-200">
                              <IconCheck className="size-3" />
                              No planner
                            </span>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => handleImportOne(ev)}
                              className="h-7 gap-1 rounded-xl border border-white/20 bg-white/10 px-2.5 text-xs text-white hover:bg-white/20 hover:text-white"
                            >
                              <IconDownload className="size-3" />
                              Importar
                            </Button>
                          )}
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            disabled={busyAction}
                            onClick={() => setEventToDelete(ev)}
                            title="Remover do Google Agenda"
                            aria-label="Remover do Google Agenda"
                            className="size-7 rounded-xl text-rose-300 hover:bg-rose-500/20 hover:text-rose-200"
                          >
                            <IconTrash className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmExportOpen} onOpenChange={setConfirmExportOpen}>
        <AlertDialogContent className="w-[calc(100%-2rem)] rounded-2xl border border-white/20 bg-[#120b36]/90 text-white backdrop-blur-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Enviar compromissos para o Google Agenda?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/75">
              Isso criará {exportableEvents.length}{" "}
              {exportableEvents.length === 1 ? "novo evento" : "novos eventos"} na sua agenda principal do Google para{" "}
              {rangeLabel}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void executeExport()}
              className="bg-white text-[color:var(--tint-pill-text)] hover:bg-white/90"
            >
              Confirmar envio
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!eventToDelete} onOpenChange={(o) => !o && setEventToDelete(null)}>
        <AlertDialogContent className="w-[calc(100%-2rem)] rounded-2xl border border-white/20 bg-[#120b36]/90 text-white backdrop-blur-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Remover evento do Google Agenda?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/75">
              O evento "{eventToDelete?.summary || "Sem título"}" será excluído permanentemente do seu Google Agenda.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void executeDeleteGcalEvent()}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              Excluir do Google Agenda
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
