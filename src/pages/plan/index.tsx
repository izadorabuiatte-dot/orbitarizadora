import { useCallback, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { IconCalendarMonth, IconLogout, IconUserEdit } from "@tabler/icons-react";
import { NatalChartIcon } from "@/components/tools/natal-chart-icon";
import { CalcCanvas } from "@/components/tools/calc-canvas";
import { AppIcon } from "@/components/tools/app-icon";
import { Button } from "@/components/base/button";
import { WeekHeading } from "@/components/week-heading";
import { WeekGrid } from "@/components/week-grid";
import { WeekToolbar } from "@/components/week-toolbar";
import { EventSheet } from "@/components/event-sheet";
import { GlassSettingsButton } from "@/components/glass-settings-button";
import { AstroPanel } from "@/components/astro-panel";
import { useStudyPlannerStore, type Event } from "@/lib/study-planner-store";
import { getWeekDays, formatWeekTitle, isToday, type IsoDate } from "@/lib/week-utils";
import { useAuth } from "@/lib/auth";
import { isProfileComplete, useProfile } from "@/lib/profile";
import { useAstroWeek } from "@/lib/use-astro";
import { useCloudSync } from "@/lib/use-cloud-sync";
import { supabase } from "@/integrations/supabase/client";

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
  const { user, loading: authLoading } = useAuth();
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

  console.log("[plan-guard]", JSON.stringify({ authLoading, user: user?.id ?? null, profileLoading, complete: !!complete, fields: profile && { d: profile.birth_date, t: profile.birth_time, lat: profile.latitude, lon: profile.longitude, tz: profile.timezone } }));
  if (!authLoading && !user) return <Navigate to="/entrar" replace />;
  if (user && !profileLoading && !complete) return <Navigate to="/perfil" replace />;

  const ghost = "size-10 p-0 text-white hover:bg-white/10 hover:text-white";

  return (
    <CalcCanvas
      appName="AstraPlan"
      tint="galaxy"
      icon={<AppIcon bare icon={<NatalChartIcon size={22} />} className="size-6" />}
      actions={
        <>
          <WeekToolbar weekDays={weekDays} weekTitle={weekTitle} onAdd={openAddFromToolbar} />
          <GlassSettingsButton />
          <Button variant="ghost" asChild className={ghost} title="Calendário do mês" aria-label="Calendário do mês">
            <Link to="/calendario"><IconCalendarMonth className="size-4" /></Link>
          </Button>
          <Button variant="ghost" asChild className={ghost} title="Dados de nascimento" aria-label="Dados de nascimento">
            <Link to="/perfil"><IconUserEdit className="size-4" /></Link>
          </Button>
          <Button variant="ghost" className={ghost} title="Sair" aria-label="Sair" onClick={() => supabase.auth.signOut()}>
            <IconLogout className="size-4" />
          </Button>
        </>
      }
      className="max-w-7xl gap-6"
    >
      <AstroPanel name={profile?.full_name ?? null} natal={natal} days={days} weekDays={weekDays} />
      <WeekHeading
        weekTitle={weekTitle}
        onPrev={() => setOffset((o) => o - 1)}
        onNext={() => setOffset((o) => o + 1)}
        onToday={() => setOffset(0)}
        isCurrentWeek={offset === 0}
        showHint={events.length === 0}
      />
      <WeekGrid weekDays={weekDays} onAdd={openAdd} onEdit={openEdit} astroByDay={days} />
      <EventSheet
        open={sheet.open}
        onOpenChange={handleSheetOpenChange}
        mode={sheet.mode}
        date={sheet.date}
        weekDays={weekDays}
        event={sheet.event}
      />
    </CalcCanvas>
  );
}

PlanPage.whyDidYouRender = true;
