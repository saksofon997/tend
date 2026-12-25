import { describe, expect, it } from "bun:test";
import type { ReactElement, ReactNode } from "react";
import type { ActivityEntryResponse } from "../../src/types";
import "../helpers/nativeModuleMocks";

const event: ActivityEntryResponse = {
  id: "event-1",
  itemId: "item-1",
  itemName: "Water plants",
  itemType: "want",
  tendedAt: "2026-06-10T12:00:00.000Z",
  createdAt: "2026-06-10T12:00:00.000Z",
};

type Props = {
  accessibilityLabel?: string;
  children?: ReactNode;
  onPress?: () => void;
  onRequestClose?: () => void;
  style?: unknown;
};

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

function pressables(node: ReactNode) {
  return elements(node).filter((element) => String(element.type) === "Pressable");
}

describe("ActivityRowSummary", () => {
  it("offers one actions button tied to the event name and date", async () => {
    const { ActivityRowSummary, activityEventSummary } = await import(
      "../../src/components/activity-row"
    );
    let opened = 0;

    const buttons = pressables(
      ActivityRowSummary({
        event,
        actionsRef: null,
        menuOpen: false,
        onOpenActions: () => opened++,
      }),
    );
    buttons[0].props.onPress?.();

    expect(buttons).toHaveLength(1);
    expect(buttons[0].props.accessibilityLabel).toBe(`Actions for ${activityEventSummary(event)}`);
    expect(activityEventSummary(event)).toStartWith("Water plants, ");
    expect(opened).toBe(1);
  });
});

describe("ActivityActionsMenu", () => {
  it("labels edit and remove for the event and wires every way out", async () => {
    const { ActivityActionsMenu, activityEventSummary } = await import(
      "../../src/components/activity-row"
    );
    const calls: string[] = [];
    const menu = ActivityActionsMenu({
      event,
      visible: true,
      onClose: () => calls.push("close"),
      onEdit: () => calls.push("edit"),
      onRemove: () => calls.push("remove"),
    });

    const [backdrop, edit, remove, cancel] = pressables(menu);
    for (const button of [edit, remove, cancel, backdrop]) {
      button.props.onPress?.();
    }
    (menu as ReactElement<Props>).props.onRequestClose?.();

    expect(edit.props.accessibilityLabel).toBe(`Edit tended event: ${activityEventSummary(event)}`);
    expect(remove.props.accessibilityLabel).toBe(
      `Remove tended event: ${activityEventSummary(event)}`,
    );
    expect(calls).toEqual(["edit", "remove", "close", "close", "close"]);
  });
});
