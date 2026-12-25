export interface SurfaceDriver {
  jump: (value: number) => void;
  /** Starts from the current value and returns a stop function. */
  animate: (value: number, onEnd: (finished: boolean) => void) => () => void;
}

export function createSurfaceTransition(onSettled: (open: boolean) => void) {
  let target = false;
  let pending = false;

  function settle() {
    if (pending) {
      pending = false;
      onSettled(target);
    }
  }

  return (open: boolean, reduceMotion: boolean, driver: SurfaceDriver): (() => void) => {
    if (open !== target) {
      target = open;
      pending = true;
    }

    const value = open ? 1 : 0;
    if (reduceMotion) {
      driver.jump(value);
      settle();
      return () => undefined;
    }

    return driver.animate(value, (finished) => {
      if (finished) {
        settle();
      }
    });
  };
}
