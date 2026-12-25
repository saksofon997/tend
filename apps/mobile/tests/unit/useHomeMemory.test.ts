import { describe, expect, it, mock } from "bun:test";
import "../helpers/nativeModuleMocks";
import { createElement } from "react";
import { act, create } from "react-test-renderer";
import { useHomeItems } from "../../src/hooks/useHomeItems";
import {
  type HomeMemory,
  createHomeMemory,
  useHomeScroll,
  useHomeSections,
} from "../../src/hooks/useHomeMemory";
import type { TendApi } from "../../src/services/tendApi";
import type { ItemResponse } from "../../src/types";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function item(id: string, lifeArea: string) {
  return { id, lifeArea, name: id, status: "fresh" } as unknown as ItemResponse;
}

function fakeApi(listItems: () => Promise<ItemResponse[]>) {
  return {
    listItems: async () => ({ items: await listItems() }),
    listReminders: async () => ({ surfaceNow: [] }),
    getSettings: async () => ({ settings: { timezone: "UTC" } }),
  } as unknown as TendApi;
}

async function mount<Result>(useHook: () => Result) {
  const result = {} as { current: Result };
  function Screen() {
    result.current = useHook();
    return null;
  }
  let renderer!: ReturnType<typeof create>;
  await act(async () => {
    renderer = create(createElement(Screen));
  });
  return { result, leave: () => act(async () => renderer.unmount()) };
}

const CLOSED = { needsAttention: false, gettingStale: false, lookingGood: false };
const NEEDS_OPEN = { ...CLOSED, needsAttention: true };

describe("Home items across tab switches", () => {
  async function visit(memory: HomeMemory) {
    const items = [item("walk", "health"), item("call", "home")];
    const api = fakeApi(async () => items);
    const screen = await mount(() => useHomeItems(api, memory));
    await act(async () => screen.result.current.setLifeAreaFilter("health"));
    await screen.leave();
  }

  it("shows the kept filter and items while revalidating", async () => {
    const memory = createHomeMemory();
    await visit(memory);
    const api = fakeApi(() => new Promise(() => {}));

    const screen = await mount(() => useHomeItems(api, memory));

    expect(screen.result.current.loaded).toBe(true);
    expect(screen.result.current.lifeAreaFilter).toBe("health");
    expect(screen.result.current.items).toHaveLength(2);
  });

  it("returns to All when the kept filter lost its items while away", async () => {
    const memory = createHomeMemory();
    await visit(memory);
    const api = fakeApi(async () => [item("call", "home")]);

    const screen = await mount(() => useHomeItems(api, memory));

    expect(screen.result.current.lifeAreaFilter).toBeNull();
    expect(memory.lifeAreaFilter).toBeNull();
  });

  it("keeps the items and filter when revalidation fails", async () => {
    const memory = createHomeMemory();
    await visit(memory);
    const api = fakeApi(async () => {
      throw new Error("offline");
    });

    const screen = await mount(() => useHomeItems(api, memory));

    expect(screen.result.current.error).not.toBeNull();
    expect(screen.result.current.items).toHaveLength(2);
    expect(screen.result.current.lifeAreaFilter).toBe("health");
  });
});

describe("useHomeSections", () => {
  it("restores a manually expanded section", async () => {
    const memory = createHomeMemory();
    const first = await mount(() => useHomeSections(memory, NEEDS_OPEN));
    await act(async () => first.result.current.toggle("lookingGood"));
    await first.leave();

    const second = await mount(() => useHomeSections(memory, NEEDS_OPEN));

    expect(second.result.current.isOpen("lookingGood")).toBe(true);
    expect(second.result.current.isOpen("needsAttention")).toBe(true);
  });

  it("forgets a manual choice once the section default changes", async () => {
    const memory = createHomeMemory();
    const first = await mount(() => useHomeSections(memory, NEEDS_OPEN));
    await act(async () => first.result.current.toggle("needsAttention"));
    await first.leave();

    const second = await mount(() => useHomeSections(memory, CLOSED));

    expect(second.result.current.isOpen("needsAttention")).toBe(false);
    expect(memory.sections).toEqual({});
  });
});

describe("useHomeScroll", () => {
  const scrolledTo = (y: number) => ({ nativeEvent: { contentOffset: { x: 0, y } } }) as never;

  async function returnTo(memory: HomeMemory, contentReady: boolean) {
    const scrollTo = mock((_options: { y: number; animated: boolean }) => undefined);
    const screen = await mount(() => {
      const scroll = useHomeScroll(memory, contentReady);
      Object.assign(scroll.scrollRef, { current: { scrollTo } });
      return scroll;
    });
    return { handlers: screen.result.current.scrollHandlers, scrollTo };
  }

  it("restores the reading position once", async () => {
    const memory = createHomeMemory();
    (await returnTo(memory, true)).handlers.onScroll(scrolledTo(320));

    const { handlers, scrollTo } = await returnTo(memory, true);
    handlers.onContentSizeChange();
    handlers.onContentSizeChange();

    expect(scrollTo.mock.calls).toEqual([[{ y: 320, animated: false }]]);
  });

  it("waits for the items before restoring", async () => {
    const { handlers, scrollTo } = await returnTo({ ...createHomeMemory(), scrollY: 320 }, false);

    handlers.onContentSizeChange();

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("does not pull the screen back after the person starts scrolling", async () => {
    const { handlers, scrollTo } = await returnTo({ ...createHomeMemory(), scrollY: 320 }, true);

    handlers.onScrollBeginDrag();
    handlers.onContentSizeChange();

    expect(scrollTo).not.toHaveBeenCalled();
  });
});
