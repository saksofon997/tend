import { beforeEach, describe, expect, it } from "bun:test";
import { setLocale, t } from "../../src/i18n";
import "../helpers/nativeModuleMocks";
import { flattenElements } from "../helpers/elementTree";
import { itemFixture } from "../helpers/items";

const noop = () => undefined;

beforeEach(() => setLocale("en"));

describe("HomeHeader", () => {
  async function render(props: { suggestion?: { name: string } | null; allFresh?: boolean } = {}) {
    const { HomeHeader } = await import("../../src/components/home-header");
    const opened: string[] = [];
    const elements = flattenElements(
      HomeHeader({
        allFresh: props.allFresh ?? false,
        displayName: "Aleksandra Konstantinović-Petrović",
        onOpenSuggestion: () => opened.push("opened"),
        suggestion: props.suggestion ?? null,
      }),
    );
    return { elements, opened, texts: elements.filter((element) => element.type === "Text") };
  }

  it("opens the suggested item when its line is pressed", async () => {
    const { elements, opened } = await render({ suggestion: { name: "Call grandma" } });
    const button = elements.find((element) => element.type === "Pressable");

    expect(button?.props.accessibilityRole).toBe("button");
    expect(button?.props.accessibilityLabel).toBe(t("home.startWith", { name: "Call grandma" }));
    (button?.props.onPress as () => void)();
    expect(opened).toEqual(["opened"]);
  });

  it("limits a long greeting to two lines but reads it in full", async () => {
    const { texts } = await render();

    expect(texts[0].props.numberOfLines).toBe(2);
    expect(texts[0].props.accessibilityLabel).toBe(
      "Welcome back, Aleksandra Konstantinović-Petrović",
    );
  });

  it("says nothing needs attention, with nothing to press, when all is fresh", async () => {
    const { elements, texts } = await render({ allFresh: true });

    expect(texts.at(-1)?.props.children).toBe("Nothing needs attention right now");
    expect(elements.some((element) => element.type === "Pressable")).toBe(false);
  });

  it("shows only the greeting when there is nothing to suggest", async () => {
    const { texts } = await render();

    expect(texts).toHaveLength(1);
  });
});

describe("ItemCardList", () => {
  const items = [itemFixture({ id: "first" }), itemFixture({ id: "second" })];

  async function renderTypes(showSwipeHint: boolean) {
    const { ItemCardList } = await import("../../src/components/item-card-list");
    const { SwipeHint } = await import("../../src/components/swipe-hint");
    const { ItemCard } = await import("@components/item-card");
    return flattenElements(
      ItemCardList({ items, onOpen: noop, onTend: async () => true, showSwipeHint }),
    )
      .filter((element) => element.type === SwipeHint || element.type === ItemCard)
      .map((element) =>
        element.type === SwipeHint ? "hint" : (element.props.item as { id: string }).id,
      );
  }

  it("puts the swipe hint right under the first card only", async () => {
    expect(await renderTypes(true)).toEqual(["first", "hint", "second"]);
  });

  it("leaves the hint out once swiping is learned", async () => {
    expect(await renderTypes(false)).toEqual(["first", "second"]);
  });
});

describe("EmptyState", () => {
  it("offers its action as a button", async () => {
    const { EmptyState } = await import("../../src/components/empty-state");
    const { PrimaryButton } = await import("../../src/components/primary-button");
    const pressed: string[] = [];
    const button = flattenElements(
      EmptyState({
        action: { label: t("home.addFirstItem"), onPress: () => pressed.push("add") },
        body: "Body",
        title: "Title",
      }),
    ).find((element) => element.type === PrimaryButton);

    expect(button?.props.label).toBe("Add your first item");
    (button?.props.onPress as () => void)();
    expect(pressed).toEqual(["add"]);
  });

  it("has no button without an action", async () => {
    const { EmptyState } = await import("../../src/components/empty-state");
    const { PrimaryButton } = await import("../../src/components/primary-button");

    expect(
      flattenElements(EmptyState({ body: "Body", title: "Title" })).some(
        (element) => element.type === PrimaryButton,
      ),
    ).toBe(false);
  });
});
