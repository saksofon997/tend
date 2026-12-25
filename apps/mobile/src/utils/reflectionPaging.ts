export type DateJump = { index: number; slide: boolean; fade: boolean; remount: boolean };

export function planDateJump({
  pages,
  nextPages,
  fromDate,
  toDate,
  reduceMotion,
}: {
  pages: string[];
  nextPages: string[];
  fromDate: string;
  toDate: string;
  reduceMotion: boolean;
}): DateJump {
  const index = nextPages.indexOf(toDate);
  const remount = pages.join() !== nextPages.join();
  const neighbour = !remount && Math.abs(index - pages.indexOf(fromDate)) === 1;
  return {
    index,
    remount,
    slide: neighbour && !reduceMotion,
    fade: !neighbour && !reduceMotion,
  };
}

/** A pager being moved by code can still report the page it is leaving. */
export function createPageGuard() {
  let target: number | null = null;
  return {
    expect(index: number) {
      target = index;
    },
    release() {
      target = null;
    },
    accepts(position: number) {
      if (target === null) {
        return true;
      }
      if (position !== target) {
        return false;
      }
      target = null;
      return true;
    },
  };
}
