"use client";

import { typeStyles } from "@/lib/design/status-labels";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import type { TendItemType } from "@tend/domain";
import { CircleDot, Heart } from "lucide-react";

interface TypeBadgeProps {
  type: TendItemType;
  size?: "sm" | "md";
  className?: string;
}

export function TypeBadge({ type, size = "sm", className }: TypeBadgeProps) {
  const { t } = useI18n();
  const styles = typeStyles(type);
  const Icon = type === "must" ? CircleDot : Heart;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-sm font-medium",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-sm",
        styles.text,
        styles.bg,
        className,
      )}
    >
      <Icon className="size-3" aria-hidden />
      {t(type === "must" ? "type.must" : "type.want")}
    </span>
  );
}
