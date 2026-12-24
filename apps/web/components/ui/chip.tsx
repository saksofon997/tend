import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import type * as React from "react";

interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  icon?: LucideIcon;
}

export function Chip({ selected = false, icon: Icon, className, children, ...props }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--tend-radius-chip)] px-3 text-[0.8125rem] font-medium transition-colors duration-[var(--tend-duration-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-9",
        selected
          ? "tend-dew-selected"
          : "tend-dew-soft border-[var(--tend-border-subtle)] text-[var(--tend-text-muted)] hover:text-foreground",
        className,
      )}
      {...props}
    >
      {Icon ? <Icon className="size-4" strokeWidth={1.5} aria-hidden /> : null}
      {children}
    </button>
  );
}
