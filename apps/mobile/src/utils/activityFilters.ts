import type { ActivityListParams } from "@utils/activitySearch";

export interface ActivityFilterValues {
  name: string;
  type: "" | "must" | "want";
  from: string;
  to: string;
}

export type ActivityCriterion = "type" | "from" | "to";

export const EMPTY_ACTIVITY_FILTERS: ActivityFilterValues = {
  name: "",
  type: "",
  from: "",
  to: "",
};

const CRITERIA: ActivityCriterion[] = ["type", "from", "to"];

export function activeCriteria(values: ActivityFilterValues) {
  return CRITERIA.filter((criterion) => values[criterion] !== "");
}

export function removeCriterion(
  values: ActivityFilterValues,
  criterion: ActivityCriterion,
): ActivityFilterValues {
  return { ...values, [criterion]: "" };
}

export function hasActivityFilters(values: ActivityFilterValues) {
  return values.name.trim() !== "" || activeCriteria(values).length > 0;
}

export function isDateRangeReversed({ from, to }: ActivityFilterValues) {
  return Boolean(from && to && from > to);
}

export function toActivityListParams(values: ActivityFilterValues): ActivityListParams {
  const reversed = isDateRangeReversed(values);
  return {
    q: values.name.trim() || undefined,
    type: values.type || undefined,
    from: reversed ? undefined : values.from || undefined,
    to: reversed ? undefined : values.to || undefined,
  };
}
