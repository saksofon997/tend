import { isCalendarDate } from "@tend/domain";

export interface ActivityListParams {
  limit?: number;
  q?: string;
  type?: "must" | "want";
  from?: string;
  to?: string;
  cursor?: string;
}

function appendQuery(parts: string[], key: string, value: string) {
  parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
}

function calendarDateOrEmpty(value: string | undefined): string {
  return value && isCalendarDate(value) ? value : "";
}

export function buildActivityListQuery(limitOrOptions?: number | ActivityListParams): string {
  const options =
    typeof limitOrOptions === "number" ? { limit: limitOrOptions } : (limitOrOptions ?? {});
  const parts: string[] = [];
  const from = calendarDateOrEmpty(options.from);
  const to = calendarDateOrEmpty(options.to);

  if (options.limit) {
    appendQuery(parts, "limit", String(options.limit));
  }
  if (options.cursor) {
    appendQuery(parts, "cursor", options.cursor);
  }
  if (options.q?.trim()) {
    appendQuery(parts, "q", options.q.trim());
  }
  if (options.type) {
    appendQuery(parts, "type", options.type);
  }
  if (from && to && from > to) {
    return parts.length > 0 ? `?${parts.join("&")}` : "";
  }
  if (from) {
    appendQuery(parts, "from", from);
  }
  if (to) {
    appendQuery(parts, "to", to);
  }

  return parts.length > 0 ? `?${parts.join("&")}` : "";
}

export interface ActivitySearchInputs {
  q?: string;
  type?: "" | "must" | "want";
  from?: string;
  to?: string;
}

export interface ActivitySearchState {
  canRequest: boolean;
  filters: ActivityListParams;
  hasFilters: boolean;
  invertedDates: boolean;
}

export function resolveActivitySearch(inputs: ActivitySearchInputs): ActivitySearchState {
  const q = inputs.q?.trim() ?? "";
  const type = inputs.type ?? "";
  const from = inputs.from ?? "";
  const to = inputs.to ?? "";
  const fromDate = calendarDateOrEmpty(from);
  const toDate = calendarDateOrEmpty(to);
  const hasInvalidDate = Boolean((from && !fromDate) || (to && !toDate));
  const invertedDates = Boolean(fromDate && toDate && fromDate > toDate);

  return {
    canRequest: !hasInvalidDate && !invertedDates,
    filters: {
      q: q || undefined,
      type: type || undefined,
      from: fromDate || undefined,
      to: toDate || undefined,
    },
    hasFilters: Boolean(q || type || from || to),
    invertedDates,
  };
}
