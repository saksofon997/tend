"use client";

import { LifeAreaTile } from "@/components/tend/life-area-tile";
import { MarkTendedButton } from "@/components/tend/mark-tended-button";
import { SwipeToTend } from "@/components/tend/swipe-to-tend";
import { TendItemMeta } from "@/components/tend/tend-item-meta";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LifeArea, TendItemType, TendStatus } from "@tend/domain";
import Link from "next/link";

export interface TendItemCardData {
  id: string;
  name: string;
  type: TendItemType;
  status: TendStatus;
  daysSinceLastTended: number | null;
  rhythmDays: number;
  lifeArea?: LifeArea | null;
  sharedWith?: { displayName: string } | null;
}

interface TendItemCardProps extends TendItemCardData {
  onTend: (id: string) => Promise<boolean>;
}

export function TendItemCard({
  id,
  name,
  type,
  status,
  daysSinceLastTended,
  rhythmDays,
  lifeArea,
  sharedWith,
  onTend,
}: TendItemCardProps) {
  const isMustAttention = type === "must" && status === "needs_attention";
  const raisedClassName = isMustAttention ? "bg-[var(--tend-bg-raised)]" : undefined;

  return (
    <SwipeToTend onTend={() => onTend(id)}>
      <Card
        className={cn(
          "relative flex items-center gap-3 p-4 transition-colors duration-[var(--tend-duration-normal)] hover:bg-[var(--tend-bg-raised)]",
          isMustAttention && "bg-[var(--tend-type-must-bg)] hover:bg-[var(--tend-type-must-bg)]",
        )}
      >
        <LifeAreaTile area={lifeArea} status={status} className={raisedClassName} />

        <div className="min-w-0 flex-1">
          <Link
            href={`/items/${id}`}
            draggable={false}
            className="block text-pretty break-words font-display text-lg font-medium leading-snug text-foreground after:absolute after:inset-0 after:rounded-[var(--tend-radius-xl)] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
          >
            {name}
          </Link>
          <TendItemMeta
            type={type}
            daysSinceLastTended={daysSinceLastTended}
            rhythmDays={rhythmDays}
            sharedWith={sharedWith}
            typeClassName={raisedClassName}
          />
        </div>

        {/* Touch swipes instead, but the button stays reachable for screen readers and keyboards. */}
        <div className="relative z-10 shrink-0 pointer-coarse:sr-only">
          <MarkTendedButton
            itemId={id}
            itemName={name}
            onTend={onTend}
            size="sm"
            variant={status === "fresh" ? "secondary" : "default"}
            className="h-9 text-sm"
          />
        </div>
      </Card>
    </SwipeToTend>
  );
}
