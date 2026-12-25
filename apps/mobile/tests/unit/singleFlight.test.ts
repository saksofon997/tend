import { describe, expect, it } from "bun:test";
import { createSingleFlight } from "../../src/utils/singleFlight";

function deferred() {
  let resolve: (saved: boolean) => void = () => undefined;
  let reject: (error: Error) => void = () => undefined;
  const promise = new Promise<boolean>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("createSingleFlight", () => {
  it("writes once when the same item is tended again before the save finishes", async () => {
    const once = createSingleFlight<boolean>();
    const save = deferred();
    let writes = 0;
    const action = () => {
      writes += 1;
      return save.promise;
    };

    const first = once("item-1", action);
    const second = once("item-1", action);
    save.resolve(true);

    expect(await Promise.all([first, second])).toEqual([true, true]);
    expect(writes).toBe(1);
  });

  it("lets different items save at the same time", async () => {
    const once = createSingleFlight<boolean>();
    let writes = 0;
    const action = async () => {
      writes += 1;
      return true;
    };

    await Promise.all([once("item-1", action), once("item-2", action)]);

    expect(writes).toBe(2);
  });

  it("allows another try after a save settles or fails", async () => {
    const once = createSingleFlight<boolean>();
    const save = deferred();

    const failed = once("item-1", () => save.promise);
    save.reject(new Error("offline"));
    await expect(failed).rejects.toThrow("offline");

    expect(await once("item-1", async () => true)).toBe(true);
    expect(await once("item-1", async () => false)).toBe(false);
  });
});
