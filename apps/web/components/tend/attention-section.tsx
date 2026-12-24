"use client";

import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import { useState } from "react";

interface AttentionSectionProps {
  title: string;
  count: number;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export function AttentionSection({
  title,
  count,
  defaultOpen = true,
  children,
}: AttentionSectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  if (count === 0) {
    return null;
  }

  return (
    <section className="mb-6">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="mb-2 flex min-h-11 w-full items-center gap-2 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-expanded={open}
      >
        <h2 className="font-display text-xl font-medium text-foreground">{title}</h2>
        <span className="rounded-full bg-card px-2 py-0.5 text-xs text-muted-foreground">
          {count}
        </span>
        <ChevronDown
          className={cn(
            "ml-auto h-4 w-4 text-muted-foreground transition-transform duration-[var(--tend-duration-fast)] motion-reduce:transition-none",
            open && "rotate-180",
          )}
          aria-hidden
        />
      </button>

      {open ? <div className="flex flex-col gap-2.5">{children}</div> : null}
    </section>
  );
}
