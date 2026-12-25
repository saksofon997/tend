import { commitsSwipe } from "@utils/swipe";
import type { Transition } from "@utils/transition";

export const SWIPE_OUT_MS = 240;
export const SWIPE_CLOSE_MS = 180;

/** Resolves to whether it saved. The list must hold still until `rowClosed`. */
export type TendAction = (rowClosed: Promise<void>) => Promise<boolean>;

interface SwipeMotionOptions {
  /** Horizontal position of the card. */
  slide: Transition;
  /** 1 when the row takes its full height, 0 when its space has closed. */
  space: Transition;
  width: () => number;
  reducedMotion: () => boolean;
  onTend: TendAction;
  onArmed: (armed: boolean) => void;
  /** The height to fold from, or null once the row lays itself out again. */
  onFold: (height: number | null) => void;
  /** Saved, and this row may still be on screen if its group did not change. */
  onSaved: () => void;
}

export function createSwipeMotion(options: SwipeMotionOptions) {
  const { slide, space, onArmed, onFold } = options;
  let saving = false;
  let grabbedAt = 0;
  let height = 0;
  let folded = space.current() !== 1;
  let waitingForHeight = false;

  const ms = (duration: number) => (options.reducedMotion() ? 0 : duration);

  function fold() {
    folded = true;
    onFold(height);
  }

  async function leave(direction: number) {
    const gone = await slide.to(direction * options.width(), ms(SWIPE_OUT_MS));
    if (gone && saving) {
      fold();
      await space.to(0, ms(SWIPE_CLOSE_MS));
    }
  }

  async function unfold() {
    if (folded && (await space.to(1, ms(SWIPE_CLOSE_MS)))) {
      folded = false;
      onFold(null);
    }
  }

  function settle() {
    onArmed(false);
    void slide.to(0, ms(SWIPE_CLOSE_MS));
  }

  /** Waits for the row's height when it has not been laid out yet. */
  function open() {
    if (height > 0) {
      fold();
      void unfold();
    } else {
      waitingForHeight = true;
    }
  }

  function finishSaving(saved: boolean) {
    saving = false;
    onArmed(false);
    if (saved) {
      options.onSaved();
      return;
    }
    void slide.to(0, ms(SWIPE_OUT_MS));
    if (folded) {
      open();
    }
  }

  /** Turning back toward the middle is a change of mind, even when the card is still far out. */
  function commits(dx: number) {
    const position = grabbedAt + dx;
    return commitsSwipe(position) && Math.sign(position) === Math.sign(dx);
  }

  async function tend(direction = 1) {
    if (saving) {
      return;
    }
    saving = true;
    onArmed(true);
    finishSaving(await options.onTend(leave(direction)));
  }

  return {
    tend,
    settle,
    /** For a row mounted closed because its tend is still being saved. */
    async resume(pending: Promise<boolean>) {
      saving = true;
      finishSaving(await pending);
    },
    canGrab: () => !saving,
    grab() {
      grabbedAt = slide.current();
    },
    drag(dx: number) {
      slide.set(grabbedAt + dx);
      onArmed(commits(dx));
    },
    release(dx: number) {
      if (commits(dx)) {
        void tend(Math.sign(dx));
      } else {
        settle();
      }
    },
    measure(nextHeight: number) {
      height = nextHeight;
      if (waitingForHeight) {
        waitingForHeight = false;
        open();
      }
    },
    /** Opens the row's space from nothing, where the list now puts it. */
    arrive() {
      slide.set(0);
      space.set(0);
      fold();
      open();
    },
    finish() {
      slide.finish();
      space.finish();
    },
    stop() {
      slide.stop();
      space.stop();
    },
  };
}
