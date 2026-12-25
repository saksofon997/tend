import { afterEach, describe, expect, it, mock, spyOn } from "bun:test";
import { runDetailTendAction } from "@/lib/items/detail-tend-action";

const itemId = "item-1";
const tendedAt = "2026-06-14T12:00:00.000Z";

afterEach(() => mock.restore());

describe("item detail tend action", () => {
  it("unlocks the calendar after a rejected write and allows the day to be added", async () => {
    const request = spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new TypeError("Connection lost"))
      .mockResolvedValueOnce(new Response());
    const refreshDetail = mock(async () => true);
    const setPending = mock((_pending: boolean) => {});
    const addDay = () =>
      runDetailTendAction({
        action: { type: "save", tendedAt },
        itemId,
        refreshDetail,
        setPending,
      });

    expect(await addDay()).toBe("writeFailed");
    expect(setPending.mock.calls).toEqual([[true], [false]]);
    expect(refreshDetail).not.toHaveBeenCalled();

    expect(await addDay()).toBe("refreshed");
    expect(request).toHaveBeenLastCalledWith(`/api/v1/items/${itemId}/tend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tendedAt }),
    });
  });

  it("clears pending on an unsuccessful write response without refreshing the detail", async () => {
    spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(null, { status: 503 }));
    const refreshDetail = mock(async () => true);
    const setPending = mock((_pending: boolean) => {});

    expect(
      await runDetailTendAction({
        action: { type: "save", tendedAt },
        itemId,
        refreshDetail,
        setPending,
      }),
    ).toBe("writeFailed");
    expect(refreshDetail).not.toHaveBeenCalled();
    expect(setPending.mock.calls).toEqual([[true], [false]]);
  });

  it("retries a failed detail read without another tend write", async () => {
    const request = spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response());
    const refreshDetail = mock(async () => true)
      .mockRejectedValueOnce(new TypeError("Connection lost"))
      .mockResolvedValueOnce(false);
    const setPending = mock((_pending: boolean) => {});
    const options = { itemId, refreshDetail, setPending };

    expect(await runDetailTendAction({ ...options, action: { type: "save", tendedAt } })).toBe(
      "refreshFailed",
    );
    expect(setPending.mock.calls).toEqual([[true], [false]]);
    expect(await runDetailTendAction({ ...options, action: { type: "refresh" } })).toBe(
      "refreshFailed",
    );
    expect(await runDetailTendAction({ ...options, action: { type: "refresh" } })).toBe(
      "refreshed",
    );

    expect(refreshDetail).toHaveBeenCalledTimes(3);
    expect(request).toHaveBeenCalledTimes(1);
    expect(setPending.mock.calls).toEqual([[true], [false], [true], [false], [true], [false]]);
  });
});
