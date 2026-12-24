"use client";

import { useI18n } from "@/lib/i18n/client";
import { MoveHorizontal } from "lucide-react";
import { useEffect, useState } from "react";

const LEARNED_KEY = "tend.swipe-learned";
const LEARNED_EVENT = "tend:swipe-learned";

export function markSwipeLearned() {
  window.localStorage.setItem(LEARNED_KEY, "1");
  window.dispatchEvent(new Event(LEARNED_EVENT));
}

/** Shown on touch screens until the first successful swipe. */
export function SwipeHint() {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(window.localStorage.getItem(LEARNED_KEY) === null);
    const hide = () => setVisible(false);
    window.addEventListener(LEARNED_EVENT, hide);
    return () => window.removeEventListener(LEARNED_EVENT, hide);
  }, []);

  if (!visible) {
    return null;
  }

  return (
    <p className="mb-3 hidden items-center gap-2 text-sm text-muted-foreground pointer-coarse:flex">
      <MoveHorizontal className="size-4 shrink-0" strokeWidth={1.5} aria-hidden />
      {t("home.swipeHint")}
    </p>
  );
}
