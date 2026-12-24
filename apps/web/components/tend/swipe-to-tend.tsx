"use client";

import { HandsGivingIcon } from "@/components/tend/hands-giving-icon";
import { markSwipeLearned } from "@/components/tend/swipe-hint";
import { isSwipe, startsAtScreenEdge, swipeProgress } from "@/lib/design/swipe";
import { cn } from "@/lib/utils";
import { type PointerEvent, type ReactNode, useRef, useState } from "react";

type Phase = "idle" | "dragging" | "leaving" | "closing";

const LEAVE_MS = 240;
const CLOSE_MS = 180;

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

interface SwipeToTendProps {
  /** Resolves to whether it saved; the card comes back when it did not. */
  onTend: () => Promise<boolean>;
  children: ReactNode;
}

export function SwipeToTend({ onTend, children }: SwipeToTendProps) {
  const [dx, setDx] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const progress = phase === "leaving" || phase === "closing" ? 1 : swipeProgress(dx);
  const leavingTo = dx < 0 ? "-110%" : "110%";

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    swiped.current = false;
    if (
      phase === "idle" &&
      event.isPrimary &&
      event.pointerType !== "mouse" &&
      !startsAtScreenEdge(event.clientX, window.innerWidth)
    ) {
      start.current = { x: event.clientX, y: event.clientY };
    }
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!start.current) {
      return;
    }

    const nextDx = event.clientX - start.current.x;
    if (phase === "idle") {
      if (!isSwipe(nextDx, event.clientY - start.current.y)) {
        return;
      }
      swiped.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      setPhase("dragging");
    }
    setDx(nextDx);
  }

  function reset() {
    start.current = null;
    setDx(0);
    setPhase("idle");
  }

  async function handlePointerUp() {
    start.current = null;
    if (phase !== "dragging") {
      return;
    }
    if (progress < 1) {
      reset();
      return;
    }

    setPhase("leaving");
    await wait(LEAVE_MS);
    setPhase("closing");
    await wait(CLOSE_MS);
    if (await onTend()) {
      markSwipeLearned();
    }
    reset();
  }

  return (
    <div
      className={cn(
        "grid transition-[grid-template-rows,opacity] ease-[var(--tend-ease)] motion-reduce:transition-none",
        phase === "closing" ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]",
      )}
      style={{ transitionDuration: `${CLOSE_MS}ms` }}
    >
      <div className={cn("relative min-h-0", phase === "closing" && "overflow-hidden")}>
        {progress > 0 ? (
          <div
            aria-hidden
            className={cn(
              "absolute inset-px flex items-center rounded-[var(--tend-radius-xl)] px-6",
              dx < 0 && "justify-end",
              progress === 1
                ? "bg-primary text-primary-foreground"
                : "bg-[var(--tend-primary-muted)] text-primary",
            )}
          >
            <span style={{ opacity: progress, transform: `scale(${0.7 + progress * 0.5})` }}>
              <HandsGivingIcon size={26} />
            </span>
          </div>
        ) : null}
        <div
          data-testid="swipe-card"
          className={cn(
            "relative touch-pan-y",
            phase !== "dragging" &&
              "transition-[transform,opacity] ease-[var(--tend-ease)] motion-reduce:transition-none",
          )}
          style={{
            opacity: phase === "leaving" || phase === "closing" ? 0 : 1 - progress * 0.25,
            transform:
              phase === "leaving" || phase === "closing"
                ? `translateX(${leavingTo})`
                : dx
                  ? `translateX(${dx}px)`
                  : undefined,
            transitionDuration: `${LEAVE_MS}ms`,
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={() => void handlePointerUp()}
          onPointerCancel={reset}
          onClickCapture={(event) => {
            if (swiped.current) {
              event.preventDefault();
              event.stopPropagation();
            }
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
