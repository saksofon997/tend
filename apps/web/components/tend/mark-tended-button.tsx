"use client";

import { HandsGivingIcon } from "@/components/tend/hands-giving-icon";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface MarkTendedButtonProps {
  itemId: string;
  itemName?: string;
  /** Resolving to `false` means it did not save. */
  onTend: (id: string) => Promise<boolean | undefined>;
  size?: "sm" | "default" | "lg";
  variant?: "default" | "secondary";
  className?: string;
  disabled?: boolean;
}

export const MARK_TENDED_CONFIRMATION_MS = 900;

export function markTendedButtonLabel({
  loading,
  confirmed,
  idleLabel = "Mark tended",
  loadingLabel = "Updating…",
  confirmedLabel = "Tended",
}: {
  loading: boolean;
  confirmed: boolean;
  idleLabel?: string;
  loadingLabel?: string;
  confirmedLabel?: string;
}) {
  if (loading) {
    return loadingLabel;
  }

  return confirmed ? confirmedLabel : idleLabel;
}

/**
 * Formats an item-specific accessible name while keeping the visible button text
 * at the start of the label so screen readers and voice control stay aligned.
 */
export function markTendedButtonAccessibleLabel({
  itemName,
  loading,
  confirmed,
  idleLabelForItem,
  loadingLabelForItem,
  confirmedLabelForItem,
}: {
  itemName?: string;
  loading: boolean;
  confirmed: boolean;
  idleLabelForItem: string;
  loadingLabelForItem: string;
  confirmedLabelForItem: string;
}) {
  if (!itemName?.trim()) {
    return undefined;
  }

  return markTendedButtonLabel({
    loading,
    confirmed,
    idleLabel: idleLabelForItem,
    loadingLabel: loadingLabelForItem,
    confirmedLabel: confirmedLabelForItem,
  });
}

export function MarkTendedButton({
  itemId,
  itemName,
  onTend,
  size = "default",
  variant = "default",
  className,
  disabled = false,
}: MarkTendedButtonProps) {
  const { t } = useI18n();
  const [loading, setLoading] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const confirmationTimeout = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (confirmationTimeout.current !== null) {
        window.clearTimeout(confirmationTimeout.current);
      }
    };
  }, []);

  async function handleClick(event: React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    setLoading(true);
    setConfirmed(false);
    try {
      if ((await onTend(itemId)) === false) {
        return;
      }

      setConfirmed(true);
      confirmationTimeout.current = window.setTimeout(() => {
        setConfirmed(false);
        confirmationTimeout.current = null;
      }, MARK_TENDED_CONFIRMATION_MS);
    } finally {
      setLoading(false);
    }
  }

  const trimmedItemName = itemName?.trim();
  const accessibleLabel = markTendedButtonAccessibleLabel({
    itemName: trimmedItemName,
    loading,
    confirmed,
    idleLabelForItem: trimmedItemName ? t("items.markTendedFor", { name: trimmedItemName }) : "",
    loadingLabelForItem: trimmedItemName
      ? t("items.markTendedUpdatingFor", { name: trimmedItemName })
      : "",
    confirmedLabelForItem: trimmedItemName
      ? t("items.markTendedConfirmedFor", { name: trimmedItemName })
      : "",
  });

  return (
    <Button
      type="button"
      size={size}
      variant={variant}
      className={cn(
        "group transition-[background-color,color,transform] hover:-translate-y-0.5 active:translate-y-0 motion-reduce:transform-none motion-reduce:transition-colors",
        confirmed &&
          "border-transparent bg-[var(--tend-success)] text-primary-foreground hover:bg-[var(--tend-success)]",
        className,
      )}
      onClick={handleClick}
      disabled={loading || disabled}
      aria-label={accessibleLabel}
      aria-live="polite"
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      ) : (
        <HandsGivingIcon
          className={cn(
            "transition-transform duration-[var(--tend-duration-fast)] ease-[var(--tend-ease)] group-hover:scale-110 group-active:scale-95 motion-reduce:transition-none",
            confirmed && "scale-110",
          )}
          size={16}
        />
      )}
      {markTendedButtonLabel({
        loading,
        confirmed,
        idleLabel: t("items.markTended"),
        loadingLabel: t("items.markTendedUpdating"),
        confirmedLabel: t("items.markTendedConfirmed"),
      })}
    </Button>
  );
}
