import { afterEach, describe, expect, it, jest, mock } from "bun:test";
import { createElement } from "react";
import { finishAnimations, focusEvents } from "../helpers/nativeModuleMocks";

const trigger = { name: "trigger" };

mock.module("lucide-react-native", () =>
  Object.fromEntries(
    [
      "Baby",
      "Car",
      "Check",
      "ChevronDown",
      "CookingPot",
      "Feather",
      "FileText",
      "Flower2",
      "Hammer",
      "HeartPulse",
      "House",
      "MessageCircleHeart",
      "PawPrint",
      "Sprout",
      "TreePine",
      "Wallet",
    ].map((name) => [name, name]),
  ),
);

const { act, create } = await import("react-test-renderer");
const { LifeAreaPicker } = await import("../../src/components/life-area-picker");
const { FOCUS_RETURN_DELAY_MS } = await import("../../src/hooks/useFocusReturn");
const { setLocale } = await import("../../src/i18n");
const { LIFE_AREA_ORDER } = await import("../../src/constants");

type Renderer = ReturnType<typeof create>;
type Area = Parameters<typeof LifeAreaPicker>[0]["selected"];

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

function render(selected: Area, onChange: (area: Area) => void = () => undefined) {
  let renderer!: Renderer;
  act(() => {
    renderer = create(createElement(LifeAreaPicker, { selected, onChange }), {
      createNodeMock: () => trigger,
    });
  });
  return renderer;
}

const byRole = (renderer: Renderer, role: string) =>
  renderer.root.findAll((node) => node.props.accessibilityRole === role);
const triggerButton = (renderer: Renderer) => byRole(renderer, "button")[0];
const isOpen = (renderer: Renderer) => {
  act(() => finishAnimations());
  return renderer.root.find((node) => String(node.type) === "Modal").props.visible;
};
const text = (node: ReturnType<typeof byRole>[number]) =>
  node
    .findAll((child) => String(child.type) === "Text")
    .map((child) => child.props.children)
    .join("");
const press = (node: { props: Record<string, unknown> }) =>
  act(() => (node.props.onPress as () => void)());
const open = (renderer: Renderer) => press(triggerButton(renderer));

afterEach(() => {
  focusEvents.length = 0;
  jest.useRealTimers();
  setLocale("en");
});

describe("LifeAreaPicker", () => {
  it("shows only the current choice until opened", () => {
    const renderer = render("pets");

    expect(isOpen(renderer)).toBe(false);
    expect(text(triggerButton(renderer))).toBe("Pets");
    expect(triggerButton(renderer).props.accessibilityLabel).toBe("Life area: Pets");
    expect(renderer.root.findAll((node) => String(node.type) === "PawPrint")).not.toHaveLength(0);
  });

  it("lists None first, then every life area, with the selection marked", () => {
    const renderer = render("vehicle");
    open(renderer);
    const options = byRole(renderer, "radio");

    expect(isOpen(renderer)).toBe(true);
    expect(options).toHaveLength(LIFE_AREA_ORDER.length + 1);
    expect(text(options[0])).toBe("None");
    expect(options.filter((node) => node.props.accessibilityState.checked).map(text)).toEqual([
      "Vehicle",
    ]);
  });

  it("reports the picked area and closes", () => {
    const picked: Area[] = [];
    const renderer = render(null, (area) => picked.push(area));
    open(renderer);
    press(byRole(renderer, "radio").find((node) => text(node) === "Health") as never);

    expect(picked).toEqual(["health"]);
    expect(isOpen(renderer)).toBe(false);
  });

  it("lets the area be cleared with None", () => {
    const picked: Area[] = [];
    const renderer = render("health", (area) => picked.push(area));
    open(renderer);
    press(byRole(renderer, "radio")[0]);

    expect(picked).toEqual([null]);
  });

  const dismissals: Array<[string, (renderer: Renderer) => void]> = [
    [
      "Android Back",
      (renderer) =>
        act(() => renderer.root.find((n) => String(n.type) === "Modal").props.onRequestClose()),
    ],
    [
      "the backdrop",
      (renderer) => press(renderer.root.find((n) => n.props.importantForAccessibility === "no")),
    ],
    ["Cancel", (renderer) => press(byRole(renderer, "button").at(-1) as never)],
  ];

  for (const [name, dismiss] of dismissals) {
    it(`closes on ${name} without changing the choice and returns focus`, () => {
      jest.useFakeTimers();
      const picked: Area[] = [];
      const renderer = render("pets", (area) => picked.push(area));
      open(renderer);
      dismiss(renderer);

      expect(isOpen(renderer)).toBe(false);
      expect(picked).toEqual([]);
      jest.advanceTimersByTime(FOCUS_RETURN_DELAY_MS);
      expect(focusEvents).toEqual([[trigger, "viewHoverEnter"]]);
    });
  }

  it("translates the row and the list into Serbian", () => {
    setLocale("sr");
    const renderer = render(null);
    open(renderer);

    expect(text(triggerButton(renderer))).toBe("Ništa");
    expect(text(byRole(renderer, "radio")[0])).toBe("Ništa");
  });
});
