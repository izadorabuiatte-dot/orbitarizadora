/**
 * Color-variant badge — a branded wrapper over shadcn `ui/badge`. Consumers
 * import from here, never from `ui/badge` directly (ui-guidelines: Badges).
 *
 * Badges are subtle tinted metadata, never solid-filled (solid = buttons) and
 * never clickable. The Study Planner event card uses `gray` for the duration
 * ("20 min") and `amber` for the test flag (`[IconFlag] Test`).
 */
import { Badge as ShadcnBadge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type BadgeColor = "gray" | "blue" | "amber" | "red" | "green" | "purple";

const colorStyles: Record<BadgeColor, string> = {
  gray: "bg-muted text-foreground border-transparent",
  blue: "bg-blue-50 text-blue-700 border-transparent",
  amber: "bg-amber-50 text-amber-700 border-transparent",
  red: "bg-red-50 text-red-700 border-transparent",
  green: "bg-green-50 text-green-700 border-transparent",
  purple: "bg-purple-50 text-purple-700 border-transparent",
};

export interface BadgeProps
  extends React.ComponentProps<typeof ShadcnBadge> {
  color?: BadgeColor;
}

const Badge = ({ color = "gray", className, ...props }: BadgeProps) => {
  return (
    <ShadcnBadge
      variant="outline"
      className={cn("gap-1 font-medium", colorStyles[color], className)}
      {...props}
    />
  );
};

export { Badge };
export type { BadgeColor };
