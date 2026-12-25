export interface TimeZoneDraft {
  saved: string | null;
  draft: string | null;
}

export type TimeZoneDraftAction =
  | { type: "loaded"; timezone: string }
  | { type: "picked"; timezone: string }
  | { type: "saved"; timezone: string };

export const emptyTimeZoneDraft: TimeZoneDraft = { saved: null, draft: null };

export function timeZoneDraftReducer(
  state: TimeZoneDraft,
  action: TimeZoneDraftAction,
): TimeZoneDraft {
  switch (action.type) {
    case "loaded":
      // A load that resolves after a save carries the older zone.
      return { ...state, saved: state.saved ?? action.timezone };
    case "picked":
      return { ...state, draft: action.timezone };
    case "saved":
      return { saved: action.timezone, draft: null };
  }
}
