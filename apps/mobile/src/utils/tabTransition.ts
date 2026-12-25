export const TAB_ORDER = ["home", "reflections", "add", "checkIn", "settings"] as const;

export type TabKey = (typeof TAB_ORDER)[number];
export type AppScreenKey = TabKey | "activity";
export type TabTransition = {
  axis: "x" | "y";
  enterOffset: number;
};

export const TAB_TRANSITION_MS = 200;
/** `--tend-ease`, shared so the dew marker and the screen move as one. */
export const TAB_TRANSITION_BEZIER = [0.25, 0.1, 0.25, 1] as const;

const TAB_HORIZONTAL_OFFSET = 18;
const ADD_TAB_ENTER_OFFSET = 36;
const ADD_TAB_EXIT_OFFSET = 12;

function asTabKey(screen: AppScreenKey): TabKey {
  return screen === "activity" ? "checkIn" : screen;
}

export function getTabSwitchDirection(from: AppScreenKey, to: AppScreenKey): -1 | 0 | 1 {
  if (from === to) {
    return 0;
  }

  const fromIndex = TAB_ORDER.indexOf(asTabKey(from));
  const toIndex = TAB_ORDER.indexOf(asTabKey(to));

  if (fromIndex === toIndex) {
    return to === "activity" ? 1 : -1;
  }

  return toIndex > fromIndex ? 1 : -1;
}

export function getTabTransition(from: AppScreenKey, to: AppScreenKey): TabTransition {
  if (from === to) {
    return { axis: "x", enterOffset: 0 };
  }

  if (to === "add") {
    return { axis: "y", enterOffset: ADD_TAB_ENTER_OFFSET };
  }

  if (from === "add") {
    return { axis: "y", enterOffset: -ADD_TAB_EXIT_OFFSET };
  }

  return { axis: "x", enterOffset: getTabSwitchDirection(from, to) * TAB_HORIZONTAL_OFFSET };
}

/** The value a screen mounts with, so it is never painted in place before its entrance. */
export function getTabEntranceStart(
  from: AppScreenKey,
  to: AppScreenKey,
  reducedMotion: boolean,
): 0 | 1 {
  return reducedMotion || from === to ? 1 : 0;
}

export function resolveHardwareBackAction(
  activeTab: AppScreenKey,
  addOrigin: AppScreenKey = "home",
): {
  consume: boolean;
  nextTab?: AppScreenKey;
} {
  if (activeTab === "home") {
    return { consume: false };
  }

  if (activeTab === "activity") {
    return { consume: true, nextTab: "checkIn" };
  }

  if (activeTab === "add") {
    return { consume: true, nextTab: addOrigin };
  }

  return { consume: true, nextTab: "home" };
}
