import { NatalChartIcon } from "@/components/tools/natal-chart-icon";
import { CalcCanvas } from "@/components/tools/calc-canvas";
import { AppIcon } from "@/components/tools/app-icon";
import { Link } from "react-router-dom";
import { IconCalendarMonth } from "@tabler/icons-react";
import { Button } from "@/components/base/button";
import { WelcomeScreen } from "@/components/welcome/welcome-screen";

/** Welcome page (`/`) — every visit starts here; "Start planning" goes to `/plan`. */
export default function Index() {
  return (
    <CalcCanvas
      appName="AstraPlan"
      tint="galaxy"
      icon={<AppIcon bare icon={<NatalChartIcon size={22} />} className="size-6" />}
      actions={
        <Button variant="ghost" asChild className="h-10 gap-2 px-3 text-white hover:bg-white/10 hover:text-white">
          <Link to="/calendario"><IconCalendarMonth className="size-4" /><span className="hidden sm:inline">Calendário</span></Link>
        </Button>
      }
      className="max-w-7xl gap-6"
    >
      <WelcomeScreen />
    </CalcCanvas>
  );
}
