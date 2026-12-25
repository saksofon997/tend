import type { Transition } from "@utils/transition";

export const UNDO_ENTER_MS = 240;
export const UNDO_LEAVE_MS = 180;
export const UNDO_MS = 6000;

interface UndoMotionOptions {
  shown: Transition;
  reducedMotion: () => boolean;
  onDismiss: () => void;
  /** Runs `action` after `ms`; returns how to cancel it. */
  schedule: (action: () => void, ms: number) => () => void;
}

export function createUndoMotion({ shown, reducedMotion, onDismiss, schedule }: UndoMotionOptions) {
  let cancelTimer = () => {};
  let undone = false;
  const ms = (duration: number) => (reducedMotion() ? 0 : duration);

  async function leave() {
    cancelTimer();
    if (await shown.to(0, ms(UNDO_LEAVE_MS))) {
      onDismiss();
    }
  }

  return {
    /** Also takes over from a tend that is still shown or already leaving. */
    show() {
      undone = false;
      cancelTimer();
      void shown.to(1, ms(UNDO_ENTER_MS));
      cancelTimer = schedule(() => void leave(), UNDO_ENTER_MS + UNDO_MS);
    },
    undo(action: () => void) {
      if (undone) {
        return;
      }
      undone = true;
      action();
      void leave();
    },
    finish: () => shown.finish(),
    stop() {
      cancelTimer();
      shown.stop();
    },
  };
}
