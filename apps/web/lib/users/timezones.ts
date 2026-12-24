const FALLBACK_TIMEZONES = [
  "UTC",
  "Europe/Belgrade",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Asia/Tokyo",
  "Australia/Sydney",
] as const;

export function listTimeZones(extra: string[] = []): string[] {
  const supported =
    typeof Intl !== "undefined" && "supportedValuesOf" in Intl
      ? Intl.supportedValuesOf("timeZone")
      : [...FALLBACK_TIMEZONES];

  return [...new Set([...supported, ...extra.filter(Boolean)])].sort((left, right) =>
    left.localeCompare(right),
  );
}
