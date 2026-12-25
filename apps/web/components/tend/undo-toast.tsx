"use client";

import { useI18n } from "@/lib/i18n/client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const UNDO_MS = 6000;

interface UndoToastProps {
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
}

export function UndoToast({ message, onUndo, onDismiss }: UndoToastProps) {
  const { t } = useI18n();
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const held = hovered || focused;

  useEffect(() => {
    if (held) return;
    const timer = window.setTimeout(() => dismiss.current(), UNDO_MS);
    return () => window.clearTimeout(timer);
  }, [held]);

  // The page content is its own stacking context, below the footer.
  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 md:bottom-8">
      <output
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={(event) => {
          // Switching windows blurs the button but leaves it focused.
          if (document.activeElement !== event.target) setFocused(false);
        }}
        className="pointer-events-auto flex min-w-0 max-w-md items-center gap-2 rounded-[var(--tend-radius-md)] border border-border bg-[var(--tend-bg-raised)] py-1 pr-1 pl-4 text-sm shadow-[var(--tend-shadow-lg)]"
      >
        <span className="min-w-0 truncate">{message}</span>
        <button
          type="button"
          onClick={onUndo}
          className="min-h-11 shrink-0 rounded-md px-3 font-medium text-primary hover:bg-[var(--tend-bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {t("common.undo")}
        </button>
      </output>
    </div>,
    document.body,
  );
}
