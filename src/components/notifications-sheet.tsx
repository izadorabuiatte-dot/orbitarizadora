import {
  IconBell,
  IconBellCheck,
  IconBellRinging,
  IconCheck,
  IconClock,
  IconFlag,
  IconSparkles,
} from "@tabler/icons-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/base/button";
import { Switch } from "@/components/ui/switch";
import { PlanetGlyph } from "@/components/astro-glyphs";
import type { AppNotification, NotificationPrefs } from "@/lib/use-notifications";
import { cn } from "@/lib/utils";

export interface NotificationsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  notifications: AppNotification[];
  unreadCount: number;
  prefs: NotificationPrefs;
  onUpdatePrefs: (patch: Partial<NotificationPrefs>) => void;
  permission: NotificationPermission | "unsupported";
  onRequestPermission: () => Promise<NotificationPermission | "unsupported">;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onSendTest: () => void;
  onOpenEvent?: (eventId: string) => void;
}

const LEAD_OPTIONS: Array<{ value: 0 | 15 | 30 | 60; label: string }> = [
  { value: 0, label: "Na hora" },
  { value: 15, label: "15 min" },
  { value: 30, label: "30 min" },
  { value: 60, label: "1 hora" },
];

export function NotificationsSheet({
  open,
  onOpenChange,
  notifications,
  unreadCount,
  prefs,
  onUpdatePrefs,
  permission,
  onRequestPermission,
  onMarkAsRead,
  onMarkAllAsRead,
  onSendTest,
  onOpenEvent,
}: NotificationsSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className="flex h-dvh w-full flex-col gap-0 overflow-hidden border-l border-white/25 bg-[#120b36]/55 bg-gradient-to-br from-white/18 via-white/5 to-transparent px-4 text-white shadow-[inset_1px_0_0_rgba(255,255,255,0.28),-20px_0_50px_-12px_rgba(0,0,0,0.6)] backdrop-blur-2xl backdrop-saturate-150 sm:max-w-md sm:px-6 [&>button]:text-white/75 [&>button]:hover:text-white"
      >
        <SheetHeader className="pb-3">
          <SheetTitle className="flex items-center gap-2 text-lg font-semibold text-white">
            <IconBell className="size-5 text-cyan-300" />
            <span>Notificações</span>
            {unreadCount > 0 ? (
              <span className="rounded-full border border-cyan-300/35 bg-cyan-400/20 px-2 py-0.5 text-xs font-medium text-cyan-100">
                {unreadCount}
              </span>
            ) : null}
          </SheetTitle>
          <SheetDescription className="text-xs text-white/70">
            Lembretes dos seus compromissos, provas e alertas dos seus trânsitos individuais.
          </SheetDescription>
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto py-2 pr-1">
          {/* Preferências de Notificação */}
          <div className="flex flex-col gap-3 rounded-2xl border border-white/15 bg-white/10 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-xl">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white">Alertas no navegador</p>
                <p className="text-[11px] text-white/65">
                  {permission === "granted"
                    ? "Permissão concedida no navegador"
                    : permission === "denied"
                      ? "Bloqueado nas configurações do navegador"
                      : permission === "unsupported"
                        ? "Alertas ativos dentro do app"
                        : "Receba avisos mesmo com a aba em segundo plano"}
                </p>
              </div>
              {permission === "default" ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void onRequestPermission()}
                  className="h-7 shrink-0 rounded-xl bg-white px-2.5 text-[11px] font-semibold text-[color:var(--tint-pill-text)] hover:bg-white/90"
                >
                  Ativar
                </Button>
              ) : permission === "granted" ? (
                <Switch
                  checked={prefs.browserEnabled}
                  onCheckedChange={(v) => onUpdatePrefs({ browserEnabled: v })}
                  aria-label="Ativar notificações do navegador"
                />
              ) : null}
            </div>

            <div className="space-y-2.5 border-t border-white/10 pt-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-white/85">Lembretes de compromissos</span>
                <Switch
                  checked={prefs.eventReminders}
                  onCheckedChange={(v) => onUpdatePrefs({ eventReminders: v })}
                  aria-label="Lembretes de compromissos"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-white/85">Trânsitos e fase da Lua do dia</span>
                <Switch
                  checked={prefs.transitAlerts}
                  onCheckedChange={(v) => onUpdatePrefs({ transitAlerts: v })}
                  aria-label="Alertas de trânsitos e Lua"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-white/85">Avisos de provas e avaliações</span>
                <Switch
                  checked={prefs.examAlerts}
                  onCheckedChange={(v) => onUpdatePrefs({ examAlerts: v })}
                  aria-label="Avisos de provas"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5 border-t border-white/10 pt-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-white/75">Antecedência padrão</span>
                <button
                  type="button"
                  onClick={onSendTest}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-200 hover:text-white"
                >
                  <IconBellRinging className="size-3.5" />
                  Testar alerta
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {LEAD_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdatePrefs({ defaultReminderMinutes: opt.value })}
                    className={cn(
                      "rounded-xl border px-2 py-1 text-[11px] font-medium transition-colors",
                      prefs.defaultReminderMinutes === opt.value
                        ? "border-white bg-white text-[color:var(--tint-pill-text)]"
                        : "border-white/15 bg-white/10 text-white/80 hover:bg-white/20",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Lista de Notificações */}
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-medium uppercase tracking-wider text-white/65">
              Avisos ({notifications.length})
            </h3>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={onMarkAllAsRead}
                className="inline-flex items-center gap-1 text-xs font-medium text-cyan-200 hover:text-white"
              >
                <IconCheck className="size-3.5" />
                Marcar todas como lidas
              </button>
            ) : null}
          </div>

          {notifications.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-white/15 bg-white/5 p-6 text-center text-white/65">
              <IconBellCheck className="size-7 text-white/50" />
              <p className="text-sm font-medium text-white/80">Tudo tranquilo por aqui</p>
              <p className="text-xs text-white/60">
                Adicione horários ou lembretes aos seus compromissos para receber avisos no momento certo.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 pb-4">
              {notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    onMarkAsRead(n.id);
                    if (n.eventId && onOpenEvent) {
                      onOpenEvent(n.eventId);
                    }
                  }}
                  className={cn(
                    "group relative flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-all",
                    n.read
                      ? "border-white/10 bg-white/[0.04] text-white/75 hover:bg-white/[0.08]"
                      : "border-white/25 bg-white/12 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:bg-white/15",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl border",
                      n.kind === "transit"
                        ? "border-cyan-300/30 bg-cyan-400/15 text-cyan-200"
                        : n.kind === "exam"
                          ? "border-amber-300/35 bg-amber-400/15 text-amber-200"
                          : "border-white/25 bg-white/15 text-white",
                    )}
                  >
                    {n.kind === "transit" && n.planetKey ? (
                      <PlanetGlyph planet={n.planetKey} className="size-4" />
                    ) : n.kind === "transit" ? (
                      <IconSparkles className="size-4" />
                    ) : n.kind === "exam" ? (
                      <IconFlag className="size-4" />
                    ) : (
                      <IconClock className="size-4" />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">{n.title}</span>
                      <span className="shrink-0 text-[10px] font-medium text-white/60">
                        {n.whenLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-white/70">{n.body}</p>
                  </div>

                  {!n.read ? (
                    <span
                      aria-label="Não lida"
                      className="mt-1.5 size-2 shrink-0 rounded-full bg-cyan-300 shadow-[0_0_8px_2px_rgba(103,232,249,0.75)]"
                    />
                  ) : null}
                </button>
              ))}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
