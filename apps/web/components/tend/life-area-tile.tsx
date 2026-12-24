import { lifeAreaIcon } from "@/lib/design/life-area-icons";
import { statusStyles } from "@/lib/design/status-labels";
import { cn } from "@/lib/utils";
import type { LifeArea, TendStatus } from "@tend/domain";

interface LifeAreaTileProps {
  area?: LifeArea | null;
  status: TendStatus;
  className?: string;
}

/** Decorative: the area and status are always written out nearby. */
export function LifeAreaTile({ area, status, className }: LifeAreaTileProps) {
  const Icon = lifeAreaIcon(area);
  const styles = statusStyles(status);

  return (
    <span
      aria-hidden
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full border border-[var(--tend-border-subtle)]",
        styles.bg,
        styles.text,
        className,
      )}
    >
      <Icon className="size-5" strokeWidth={1.5} />
    </span>
  );
}
