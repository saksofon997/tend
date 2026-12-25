import { describe, expect, it } from "bun:test";
import { en } from "@/i18n/en";
import { sr } from "@/i18n/sr";
import {
  INITIAL_CAROUSEL_STATE,
  accessibilityActionStep,
  carouselReducer,
  shouldAutoAdvance,
  slideImageHeight,
} from "@/utils/welcomeCarousel";

const idle = { visitorTookOver: false, reduceMotion: false, screenReader: false };

describe("welcome carousel paging", () => {
  it("advances on its own and wraps after the last slide", () => {
    const last = { index: 4, visitorTookOver: false };

    expect(carouselReducer(last, { type: "autoAdvance", count: 5 }).index).toBe(0);
  });

  it("stays put once the visitor has touched it", () => {
    const touched = carouselReducer(INITIAL_CAROUSEL_STATE, { type: "interact" });

    expect(carouselReducer(touched, { type: "autoAdvance", count: 5 })).toEqual(touched);
  });

  it("stops auto-advance after deliberate paging", () => {
    const paged = carouselReducer(INITIAL_CAROUSEL_STATE, { type: "goTo", index: 1, count: 5 });

    expect(paged).toEqual({ index: 1, visitorTookOver: true });
  });

  it("does not wrap when paging past either end", () => {
    const before = carouselReducer(INITIAL_CAROUSEL_STATE, { type: "goTo", index: -1, count: 5 });
    const after = carouselReducer(INITIAL_CAROUSEL_STATE, { type: "goTo", index: 5, count: 5 });

    expect([before.index, after.index]).toEqual([0, 4]);
  });

  it("maps adjustable actions to a step", () => {
    expect(["increment", "decrement", "activate"].map(accessibilityActionStep)).toEqual([1, -1, 0]);
  });
});

describe("welcome carousel auto-advance", () => {
  it("runs for an untouched carousel without accessibility preferences", () => {
    expect(shouldAutoAdvance(idle)).toBe(true);
  });

  it.each([
    ["the visitor took over", { visitorTookOver: true }],
    ["reduced motion is on", { reduceMotion: true }],
    ["a screen reader is on", { screenReader: true }],
    ["reduced motion is not known yet", { reduceMotion: null }],
    ["screen reader state is not known yet", { screenReader: null }],
  ])("is off when %s", (_, override) => {
    expect(shouldAutoAdvance({ ...idle, ...override })).toBe(false);
  });
});

describe("welcome carousel illustration size", () => {
  it("keeps the 4:3 shape on a tall screen", () => {
    expect(slideImageHeight({ imageWidth: 336, windowHeight: 800, fontScale: 1 })).toBe(252);
  });

  it("gives up height to enlarged text on a short screen", () => {
    expect(slideImageHeight({ imageWidth: 336, windowHeight: 640, fontScale: 1.6 })).toBe(152);
  });

  it("never shrinks the illustration away", () => {
    expect(slideImageHeight({ imageWidth: 336, windowHeight: 480, fontScale: 2 })).toBe(120);
  });
});

describe("welcome carousel copy", () => {
  it.each([en, sr])("keeps both slide position placeholders", (dictionary) => {
    expect(dictionary["auth.splash.position"]).toContain("{{current}}");
    expect(dictionary["auth.splash.position"]).toContain("{{total}}");
  });
});
