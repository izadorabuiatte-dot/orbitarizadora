import { Link } from "react-router-dom";
import { CalcCanvas } from "@/components/tools/calc-canvas";
import { AppIcon } from "@/components/tools/app-icon";
import { NatalChartIcon } from "@/components/tools/natal-chart-icon";
import { Button } from "@/components/base/button";

export default function NotFound() {
  return (
    <CalcCanvas
      appName="Órbita"
      tint="galaxy"
      icon={<AppIcon bare icon={<NatalChartIcon size={32} />} className="size-8" />}
      className="max-w-lg items-center justify-center py-24 text-center"
    >
      <div className="card-tonal flex w-full flex-col items-center gap-4 rounded-3xl p-8">
        <h1 className="type-h1 text-white">404</h1>
        <p className="text-sm text-white/75">Página não encontrada.</p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          <Button asChild className="bg-white text-[color:var(--tint-pill-text)] hover:bg-white/90">
            <Link to="/">Voltar ao início</Link>
          </Button>
          <Button variant="ghost" asChild className="bg-white/10 text-white hover:bg-white/20 hover:text-white">
            <Link to="/plan">Ir para o Planner</Link>
          </Button>
        </div>
      </div>
    </CalcCanvas>
  );
}
