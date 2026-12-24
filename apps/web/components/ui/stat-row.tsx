import { cn } from "@/lib/utils";

export interface Stat {
  label: string;
  value: string;
  unit?: string;
}

interface StatRowProps {
  stats: Stat[];
  className?: string;
}

/** Up to three plain figures side by side. Never a score, target, or trend. */
export function StatRow({ stats, className }: StatRowProps) {
  return (
    <dl className={cn("grid grid-cols-3 divide-x divide-[var(--tend-border-subtle)]", className)}>
      {stats.map((stat) => (
        <div key={stat.label} className="flex min-w-0 flex-col items-center gap-1 px-2 text-center">
          <dt className="text-pretty text-xs text-muted-foreground sm:text-sm">{stat.label}</dt>
          <dd className="mt-auto font-display text-3xl leading-none text-foreground">
            {stat.value}
            {stat.unit ? (
              <span className="ml-1 font-sans text-sm text-muted-foreground">{stat.unit}</span>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}
