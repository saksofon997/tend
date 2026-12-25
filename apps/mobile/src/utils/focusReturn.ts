// A dismissing dialog or modal still owns the window, so an immediate focus request is dropped.
export const FOCUS_RETURN_DELAY_MS = 350;

export function createFocusReturn(focus: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;

  function cancel() {
    if (timer) {
      clearTimeout(timer);
    }
  }

  return {
    cancel,
    schedule() {
      cancel();
      timer = setTimeout(focus, FOCUS_RETURN_DELAY_MS);
    },
  };
}
