import { afterEach, describe, expect, it } from "bun:test";
import type { ReactElement, ReactNode } from "react";
import { setLocale } from "../../src/i18n";
import type { ItemResponse } from "../../src/types";
import "../helpers/nativeModuleMocks";

type Props = Record<string, unknown> & { children?: ReactNode };

const longName = "Aleksandra Konstantinopoljska-Vukadinović";

const item = {
  id: "item-1",
  name: "Water the balcony plants",
  type: "must",
  status: "needs_attention",
  daysSinceLastTended: 9,
  rhythmDays: 7,
  lifeArea: null,
  sharedWith: { displayName: longName },
} as ItemResponse;

function elements(node: ReactNode): ReactElement<Props>[] {
  if (Array.isArray(node)) {
    return node.flatMap(elements);
  }
  if (!node || typeof node !== "object" || !("props" in node)) {
    return [];
  }
  const element = node as ReactElement<Props>;
  return [element, ...elements(element.props.children)];
}

async function render(overrides: Partial<ItemResponse> = {}, pending = false) {
  const { ItemCard } = await import("../../src/components/item-card");
  const { MarkTendedButton } = await import("../../src/components/mark-tended-button");
  const calls = { open: 0, tend: 0 };
  const all = elements(
    ItemCard({
      item: { ...item, ...overrides },
      pending,
      onOpen: () => {
        calls.open += 1;
      },
      onTend: async () => {
        calls.tend += 1;
        return true;
      },
    }),
  );
  const find = (type: unknown) => {
    const found = all.find((element) => element.type === type);
    if (!found) {
      throw new Error("element not rendered");
    }
    return found;
  };
  return {
    all,
    calls,
    detail: find("Pressable"),
    button: find(MarkTendedButton),
    texts: all.filter((element) => element.type === "Text"),
  };
}

afterEach(() => setLocale("en"));

describe("ItemCard", () => {
  it("speaks status, last tended, rhythm, type and sharing after the name", async () => {
    const { detail } = await render();

    expect(detail.props.accessibilityLabel).toBe(
      `Water the balcony plants. Needs attention. Last tended 9 days ago. Every 7 days. Must. With ${longName}`,
    );
  });

  it("leaves sharing out for a solo item", async () => {
    const { detail } = await render({ sharedWith: null });

    expect(detail.props.accessibilityLabel).toEndWith("Every 7 days. Must");
  });

  it("keeps the tend button outside the detail target", async () => {
    const { detail, button, calls } = await render();

    expect(elements(detail.props.children)).not.toContain(button);
    (button.props.onPress as () => void)();
    expect(calls).toEqual({ open: 0, tend: 1 });
  });

  it("tends from the accessibility action and ignores other actions", async () => {
    const { detail, calls } = await render();
    const act = detail.props.onAccessibilityAction as (event: unknown) => void;

    act({ nativeEvent: { actionName: "activate" } });
    act({ nativeEvent: { actionName: "tend" } });

    expect(calls).toEqual({ open: 0, tend: 1 });
  });

  it("opens the detail without tending", async () => {
    const { detail, calls } = await render();

    (detail.props.onPress as () => void)();

    expect(calls).toEqual({ open: 1, tend: 0 });
  });

  it("names the item on the button and reports saving", async () => {
    const idle = await render();
    const saving = await render({}, true);

    expect(idle.button.props.accessibilityLabel).toBe("Mark tended: Water the balcony plants");
    expect(saving.button.props.pending).toBe(true);
    expect(saving.button.props.accessibilityLabel).toBe("Updating…");
  });

  it("never truncates long names", async () => {
    const { texts } = await render({ name: longName.repeat(3) });

    expect(texts.every((text) => text.props.numberOfLines === undefined)).toBe(true);
    expect(texts.map((text) => text.props.children)).toContain(`With ${longName}`);
  });

  it("speaks Serbian", async () => {
    setLocale("sr");
    const { detail, button } = await render();

    expect(detail.props.accessibilityLabel).toContain("Traži pažnju");
    expect(button.props.accessibilityLabel).toBe("Označi kao pobrinuto: Water the balcony plants");
  });
});
