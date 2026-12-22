import { useCallback, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { IconBell, IconCalendarMonth, IconLogout, IconPlayerPause, IconPlayerPlay, IconSparkles } from "@tabler/icons-react";
import { NatalChartIcon } from "@/components/tools/natal-chart-icon";
import { CalcCanvas } from "@/components/tools/calc-canvas";
import { AppIcon } from "@/components/tools/app-icon";
import { Button } from "@/components/base/button";
import { WeekHeading } from "@/components/week-heading";
import { WeekGrid } from "@/components/week-grid";
import { WeekToolbar } from "@/components/week-toolbar";
import { EventSheet } from "@/components/event-sheet";
import { AstroPanel } from "@/components/astro-panel";
import { GoogleCalendarDialog } from "@/components/google-calendar-dialog";
import { NotificationsSheet } from "@/components/notifications-sheet";
import { useNotifications } from "@/lib/use-notifications";
import { useStudyPlannerStore, type Event } from "@/lib/study-planner-store";
import { getWeekDays, formatWeekTitle, isToday, type IsoDate } from "@/lib/week-utils";
import { useAuth } from "@/lib/auth";
import { isProfileComplete, useProfile } from "@/lib/profile";
import { useAstroWeek } from "@/lib/use-astro";
import { useCloudSync } from "@/lib/use-cloud-sync";
import { cn } from "@/lib/utils";
import { ConstellationIcon, useConstellations } from "@/components/gravity-stars";

interface SheetState {
  open: boolean;
  mode: "add" | "edit";
  date: IsoDate;
  event?: Event;
}

/**
 * Astrological planner (`/plan`) — requires an account and birth data.
 * The week grid is the original planner; each day also shows the moon phase
 * and the transits that touch the user's natal chart.
 */
export default function PlanPage() {
  const { user, loading: authLoading, signOut } = useAuth();
  const { profile, loading: profileLoading } = useProfile(user?.id);
  useCloudSync(user?.id);
  const { events } = useStudyPlannerStore();
  const [offset, setOffset] = useState(0);

  const weekDays = useMemo(() => getWeekDays(offset), [offset]);
  const weekTitle = useMemo(() => formatWeekTitle(weekDays), [weekDays]);
  const complete = isProfileComplete(profile) ? profile : null;
  const { natal, days } = useAstroWeek(complete, weekDays);

  const [sheet, setSheet] = useState<SheetState>({ open: false, mode: "add", date: weekDays[0] });
  const openAdd = useCallback((date: IsoDate) => setSheet({ open: true, mode: "add", date }), []);
  const openAddFromToolbar = useCallback(() => openAdd(weekDays.find(isToday) ?? weekDays[0]), [openAdd, weekDays]);
  const openEdit = useCallback((event: Event) => setSheet({ open: true, mode: "edit", date: event.date, event }), []);
  const handleSheetOpenChange = useCallback((open: boolean) => setSheet((prev) => ({ ...prev, open })), []);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [gcalOpen, setGcalOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [constellations, setConstellations] = useConstellations();
  const [plannerDrift, setPlannerDrift] = useState(() => localStorage.getItem("astraplan:planner-drift") !== "off");

  const {
    notifications,
    unreadCount,
    prefs: notifPrefs,
    updatePrefs: updateNotifPrefs,
    permission: notifPermission,
    requestPermission: requestNotifPermission,
    markAsRead,
    markAllAsRead,
    sendTestNotification,
  } = useNotifications(events, days);

  const togglePlannerDrift = useCallback(() => {
    setPlannerDrift((prev) => {
      const next = !prev;
      localStorage.setItem("astraplan:planner-drift", next ? "on" : "off");
      return next;
    });
  }, []);

  if (!authLoading && !user) return <Navigate to="/entrar" replace />;
  if (user && !profileLoading && !complete) return <Navigate to="/perfil" replace />;

  const ghost = "liquid-glass-pill glass-bar-btn text-white hover:text-white";

  return (
    <CalcCanvas
      appName="Órbita"
      tint="galaxy"
      hideHeader
      className="glass-plan-main max-w-[1720px] w-full gap-6 px-4 py-5 pr-16 sm:px-6 sm:py-6 sm:pr-20"
    >
      <div className="glass-plan-layout flex flex-col lg:flex-row gap-5 lg:gap-6 items-start w-full min-w-0">
        {/* Sidebar astrológica posicionada na horizontal do lado esquerdo */}
        {sidebarOpen ? (
          <aside
            aria-label="Painel astral"
            className="glass-plan-aside w-full min-w-0 lg:w-[330px] xl:w-[390px] shrink-0 lg:sticky lg:top-6 flex flex-col gap-4 order-2 lg:order-1"
          >
            <AstroPanel
              name={profile?.full_name ?? null}
              natal={natal}
              days={days}
              weekDays={weekDays}
              timeZone={complete?.timezone}
            />
          </aside>
        ) : null}

        {/* Planner semanal principal */}
        <section aria-label="Planner da semana" className="flex-1 min-w-0 w-full flex flex-col gap-4 sm:gap-5 order-1 lg:order-2">
          <WeekHeading
            weekTitle={weekTitle}
            onPrev={() => setOffset((o) => o - 1)}
            onNext={() => setOffset((o) => o + 1)}
            onToday={() => setOffset(0)}
            isCurrentWeek={offset === 0}
            showHint={events.length === 0}
          />
          <WeekGrid weekDays={weekDays} onAdd={openAdd} onEdit={openEdit} astroByDay={days} autoScroll={plannerDrift} />
        </section>

        {/* Coluna vertical em Liquid Glass no lado direito de cima até em baixo */}
        <nav
          aria-label="Navegação rápida"
          className="liquid-glass-bar glass-bar-vertical fixed top-0 bottom-0 right-0 z-40 ml-1 -mr-[1px] flex w-14 flex-col items-center justify-between border-l border-white/35 pl-1 pr-[5px] pb-[21px] transition-[width] duration-200"
        >
          <Link
            to="/"
            title="Órbita"
            aria-label="Órbita"
            className="glass-bar-brand-link flex h-14 w-14 shrink-0 items-center justify-center transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          >
            <AppIcon
              bare
              icon={<NatalChartIcon size={32} />}
              className="glass-bar-brand-logo size-8 shrink-0"
            />
            <span className="font-brandmark glass-bar-brand-label truncate whitespace-nowrap text-[15px] font-semibold tracking-tight text-white">
              Órbita
            </span>
          </Link>
          <div className="glass-bar-nav-stack my-auto flex flex-col items-center gap-3">
            <WeekToolbar
              weekDays={weekDays}
              weekTitle={weekTitle}
              onAdd={openAddFromToolbar}
              onGoogleCalendar={() => setGcalOpen(true)}
              side="left"
              expandOnLandscape
            />
            <Button
              variant="ghost"
              className={cn(ghost, sidebarOpen && "liquid-glass-pill-active")}
              title={sidebarOpen ? "Ocultar painel astral à esquerda" : "Mostrar painel astral à esquerda"}
              aria-label="Alternar painel astral à esquerda"
              onClick={() => setSidebarOpen((v) => !v)}
            >
              <IconSparkles className="glass-bar-btn-icon size-4 shrink-0" />
              <span className="glass-bar-btn-label">Painel astral</span>
            </Button>
            <Button
              variant="ghost"
              className={cn(ghost, constellations && "liquid-glass-pill-active")}
              title={constellations ? "Ocultar linhas de constelação" : "Mostrar linhas de constelação"}
              aria-label="Alternar linhas de constelação"
              aria-pressed={constellations}
              onClick={() => setConstellations((v) => !v)}
            >
              <ConstellationIcon className="glass-bar-btn-icon size-4 shrink-0" />
              <span className="glass-bar-btn-label">Constelações</span>
            </Button>
            <Button
              variant="ghost"
              className={cn(ghost, plannerDrift && "liquid-glass-pill-active")}
              title={plannerDrift ? "Pausar rolagem da agenda" : "Ligar rolagem da agenda"}
              aria-label="Alternar rolagem automática da agenda"
              aria-pressed={plannerDrift}
              onClick={togglePlannerDrift}
            >
              {plannerDrift ? (
                <IconPlayerPause className="glass-bar-btn-icon size-4 shrink-0" />
              ) : (
                <IconPlayerPlay className="glass-bar-btn-icon size-4 shrink-0" />
              )}
              <span className="glass-bar-btn-label">Rolagem</span>
            </Button>
            <Button variant="ghost" asChild className={ghost} title="Calendário do mês" aria-label="Calendário do mês">
              <Link to="/calendario">
                <IconCalendarMonth className="glass-bar-btn-icon size-4 shrink-0" />
                <span className="glass-bar-btn-label">Calendário</span>
              </Link>
            </Button>
            <Button
              variant="ghost"
              className={cn(ghost, "relative", notifOpen && "liquid-glass-pill-active")}
              title="Notificações e lembretes"
              aria-label="Notificações e lembretes"
              onClick={() => setNotifOpen(true)}
            >
              <IconBell className="glass-bar-btn-icon size-4 shrink-0" />
              <span className="glass-bar-btn-label">Notificações</span>
              {unreadCount > 0 ? (
                <span
                  aria-label={`${unreadCount} não lidas`}
                  className="glass-bar-badge absolute -right-1 -top-1 flex min-w-4 h-4 items-center justify-center rounded-full bg-cyan-400 px-1 text-[10px] font-bold leading-none text-slate-950 shadow-[0_0_8px_rgba(34,211,238,0.85)]"
                >
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              ) : null}
            </Button>
          </div>
          <Button variant="ghost" className={ghost} title="Sair" aria-label="Sair" onClick={() => signOut()}>
            <IconLogout className="glass-bar-btn-icon size-4 shrink-0" />
            <span className="glass-bar-btn-label">Sair</span>
          </Button>
        </nav>
      </div>

      <EventSheet
        open={sheet.open}
        onOpenChange={handleSheetOpenChange}
        mode={sheet.mode}
        date={sheet.date}
        weekDays={weekDays}
        event={sheet.event}
        astroByDay={days}
      />

      <GoogleCalendarDialog
        open={gcalOpen}
        onOpenChange={setGcalOpen}
        startDate={weekDays[0]}
        endDate={weekDays[weekDays.length - 1]}
        rangeLabel={weekTitle}
      />

      <NotificationsSheet
        open={notifOpen}
        onOpenChange={setNotifOpen}
        notifications={notifications}
        unreadCount={unreadCount}
        prefs={notifPrefs}
        onUpdatePrefs={updateNotifPrefs}
        permission={notifPermission}
        onRequestPermission={requestNotifPermission}
        onMarkAsRead={markAsRead}
        onMarkAllAsRead={markAllAsRead}
        onSendTest={sendTestNotification}
        onOpenEvent={(eventId) => {
          const found = events.find((ev) => ev.id === eventId);
          if (found) {
            setNotifOpen(false);
            openEdit(found);
          }
        }}
      />
    </CalcCanvas>
  );
}

PlanPage.whyDidYouRender = true;
