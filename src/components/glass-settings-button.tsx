import { useState } from "react";
import { IconPalette } from "@tabler/icons-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/base/button";
import { DEFAULT_GLASS, GLASS_COLORS, loadGlassSettings, saveGlassSettings } from "@/lib/glass-settings";
import { cn } from "@/lib/utils";

/** Header button: pick the glass cards' color and transparency (like macOS accent settings). */
export function GlassSettingsButton() {
  const [s, setS] = useState(loadGlassSettings);
  const update = (next: typeof s) => { setS(next); saveGlassSettings(next); };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" className="size-10 p-0 text-white hover:bg-white/10 hover:text-white" title="Personalizar cartões" aria-label="Personalizar cartões">
          <IconPalette className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="card-glass w-72 space-y-4 border-0">
        <p className="text-sm font-semibold">Personalizar cartões</p>
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Cor do vidro</p>
          <div className="flex flex-wrap gap-2">
            {GLASS_COLORS.map((c) => (
              <button
                key={c.rgb}
                type="button"
                title={c.name}
                aria-label={c.name}
                onClick={() => update({ ...s, tint: c.rgb })}
                className={cn("size-8 rounded-full border border-black/10 shadow-sm", s.tint === c.rgb && "ring-2 ring-primary ring-offset-2")}
                style={{ backgroundColor: `rgb(${c.rgb})` }}
              />
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Transparência: {Math.round((1 - s.opacity) * 100)}%</p>
          <Slider min={5} max={70} step={1} value={[Math.round((1 - s.opacity) * 100)]}
            onValueChange={([v]) => update({ ...s, opacity: 1 - v / 100 })} />
        </div>
        <Button variant="outline" size="sm" onClick={() => update(DEFAULT_GLASS)}>Restaurar padrão</Button>
      </PopoverContent>
    </Popover>
  );
}
