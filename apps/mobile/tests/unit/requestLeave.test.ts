import { describe, expect, it, mock } from "bun:test";
import { requestLeave } from "../../src/utils/requestLeave";

function attempt(state: { dirty: boolean; saving: boolean }) {
  const leave = mock(() => undefined);
  const confirm = mock((_discard: () => void) => undefined);
  requestLeave({ ...state, leave, confirm });
  return { leave, confirm };
}

describe("requestLeave", () => {
  it("leaves at once when nothing changed", () => {
    const { leave, confirm } = attempt({ dirty: false, saving: false });

    expect(leave).toHaveBeenCalledTimes(1);
    expect(confirm).not.toHaveBeenCalled();
  });

  it("asks before leaving unsaved changes, and leaves only once discarded", () => {
    const { leave, confirm } = attempt({ dirty: true, saving: false });

    expect(leave).not.toHaveBeenCalled();
    confirm.mock.calls[0]?.[0]();
    expect(leave).toHaveBeenCalledTimes(1);
  });

  it("stays put while a save is in flight", () => {
    const { leave, confirm } = attempt({ dirty: true, saving: true });

    expect(leave).not.toHaveBeenCalled();
    expect(confirm).not.toHaveBeenCalled();
  });
});
