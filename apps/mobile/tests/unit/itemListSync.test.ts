import { describe, expect, it } from "bun:test";
import { createItemListSync } from "../../src/utils/itemListSync";

function controlledFetch() {
  const requests: PromiseWithResolvers<string>[] = [];
  const sync = createItemListSync(() => {
    const request = Promise.withResolvers<string>();
    requests.push(request);
    return request.promise;
  });
  return { requests, sync };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("createItemListSync", () => {
  it("refetches when a tend lands during a slow refresh", async () => {
    const { requests, sync } = controlledFetch();
    const refresh = sync.load();

    await sync.write(async () => "tended");
    requests[0].resolve("before tend");
    await settle();
    requests[1].resolve("after tend");

    expect(await refresh).toBe("after tend");
  });

  it("drops an older refresh that finishes after the load following an undo", async () => {
    const { requests, sync } = controlledFetch();
    const refresh = sync.load();

    await sync.write(async () => "undone");
    const reload = sync.load();
    requests[1].resolve("after undo");
    requests[0].resolve("before undo");

    expect(await reload).toBe("after undo");
    expect(await refresh).toBeNull();
    expect(requests).toHaveLength(2);
  });

  it("leaves the newest of two overlapping refreshes in charge", async () => {
    const { requests, sync } = controlledFetch();
    const first = sync.load();
    const second = sync.load();

    requests[0].reject(new Error("offline"));
    expect(await first).toBeNull();

    requests[1].resolve("newest");
    expect(await second).toBe("newest");
  });

  it("refetches after a failed write, which may have reached the server", async () => {
    const { requests, sync } = controlledFetch();
    const refresh = sync.load();

    await expect(sync.write(() => Promise.reject(new Error("timeout")))).rejects.toThrow("timeout");
    requests[0].resolve("uncertain");
    await settle();
    requests[1].resolve("confirmed");

    expect(await refresh).toBe("confirmed");
  });

  it("reports the failure of the latest load", async () => {
    const { requests, sync } = controlledFetch();
    const refresh = sync.load();

    requests[0].reject(new Error("offline"));

    await expect(refresh).rejects.toThrow("offline");
  });
});
