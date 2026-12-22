import { NatalChartIcon } from "@/components/tools/natal-chart-icon";
import { CalcCanvas } from "@/components/tools/calc-canvas";
import { AppIcon } from "@/components/tools/app-icon";
import { Link } from "react-router-dom";
import { Button } from "@/components/base/button";
import { WelcomeScreen } from "@/components/welcome/welcome-screen";
import { GlowingBookIcon } from "@/components/glowing-book-icon";

/** Welcome page (`/`) — every visit starts here; "Start planning" goes to `/plan`. */
export default function Index() {
  return (
    <CalcCanvas
      appName="Órbita"
      tint="galaxy"
      icon={<AppIcon bare icon={<NatalChartIcon size={32} />} className="size-8 shrink-0" />}
      actions={
        <Button
          variant="ghost"
          asChild
          className="liquid-glass-pill glass-bar-btn text-white hover:text-white"
          title="Planner"
          aria-label="Planner"
        >
          <Link to="/plan">
            <GlowingBookIcon className="glass-bar-btn-icon" />
            <span className="glass-bar-btn-label">Planner</span>
          </Link>
        </Button>
      }
      className="max-w-7xl gap-6"
    >
      <WelcomeScreen />
    </CalcCanvas>
  );
}
