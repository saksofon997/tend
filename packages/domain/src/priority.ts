import type { TendItemType } from "./types";

const RHYTHM_CUSHION_DAYS = 3;
const MUST_HEAD_START = 0.5;
const WANT_DRIFT_CAP = 1;

export interface PriorityInput {
  type: TendItemType;
  rhythmDays: number;
  daysSinceLastTended: number | null;
}

/**
 * How far past its rhythm something is, relative to that rhythm: 5 days late matters more for a
 * weekly tend than a yearly one. The cushion keeps daily tends from jumping ahead after one day.
 */
function drift({ rhythmDays, daysSinceLastTended }: PriorityInput): number {
  if (daysSinceLastTended === null) {
    return WANT_DRIFT_CAP;
  }

  return Math.max(0, daysSinceLastTended - rhythmDays) / (rhythmDays + RHYTHM_CUSHION_DAYS);
}

/**
 * Higher comes first. Musts get a head start, so a want only leads when it has drifted clearly
 * further. Want drift is capped, so an abandoned hobby can never outrank a must that is truly late.
 */
export function attentionPriority(input: PriorityInput): number {
  return input.type === "must"
    ? MUST_HEAD_START + drift(input)
    : Math.min(WANT_DRIFT_CAP, drift(input));
}
