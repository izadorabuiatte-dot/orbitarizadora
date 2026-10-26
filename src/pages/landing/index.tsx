import { NatalChartIcon } from "@/components/tools/natal-chart-icon";
import { CalcCanvas } from "@/components/tools/calc-canvas";
import { AppIcon } from "@/components/tools/app-icon";
import { WelcomeScreen } from "@/components/welcome/welcome-screen";

/** Welcome page (`/`) — every visit starts here; "Start planning" goes to `/plan`. */
export default function Index() {
  return (
    <CalcCanvas
      appName="AstraPlan"
      tint="galaxy"
      icon={<AppIcon bare icon={<NatalChartIcon size={22} />} className="size-6" />}
      className="max-w-7xl gap-6"
    >
      <WelcomeScreen />
    </CalcCanvas>
  );
}
