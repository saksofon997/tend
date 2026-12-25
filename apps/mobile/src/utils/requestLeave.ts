export function requestLeave({
  dirty,
  saving,
  leave,
  confirm,
}: {
  dirty: boolean;
  saving: boolean;
  leave: () => void;
  confirm: (discard: () => void) => void;
}) {
  // A prompt cannot cancel a request already sent, so hold until it settles.
  if (saving) {
    return;
  }

  if (dirty) {
    confirm(leave);
    return;
  }

  leave();
}

export type LeaveGuard = (leave: () => void) => void;
