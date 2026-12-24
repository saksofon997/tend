import { calendarDateString, instantForCalendarDay } from "@tend/domain";
import type { LifeArea } from "@tend/domain";

export const LIFE_AREA_ORDER: Array<Exclude<LifeArea, "personal">> = [
  "self_care",
  "health",
  "relationships",
  "kids_family",
  "household",
  "food_kitchen",
  "outdoor",
  "pets",
  "finance",
  "life_admin",
  "home_maintenance",
  "vehicle",
];

export const LIFE_AREA_LABELS: Record<LifeArea, string> = {
  household: "Household",
  health: "Health",
  relationships: "Relationships",
  pets: "Pets",
  vehicle: "Vehicle",
  life_admin: "Life admin",
  self_care: "Self-care",
  finance: "Finance",
  food_kitchen: "Food & kitchen",
  home_maintenance: "Home maintenance",
  outdoor: "Outdoor",
  kids_family: "Kids & family",
  personal: "Personal",
};

export const RHYTHM_MIN_DAYS = 1;
export const RHYTHM_MAX_DAYS = 365;

export const RHYTHM_OPTIONS = [
  { label: "Daily", days: 1 },
  { label: "Weekly", days: 7 },
  { label: "Every 2 weeks", days: 14 },
  { label: "Monthly", days: 30 },
] as const;

export type RhythmOption = { label: string; days: number };

export function isPresetRhythm(
  days: number,
  options: readonly RhythmOption[] = RHYTHM_OPTIONS,
): boolean {
  return options.some((option) => option.days === days);
}

export function todayDateInputValue(timeZone: string, now: Date = new Date()): string {
  return calendarDateString(now, timeZone);
}

export function dateInputToIso(
  dateValue: string,
  timeZone: string,
  now: Date = new Date(),
): string {
  return instantForCalendarDay(dateValue, timeZone, now).toISOString();
}

export function isoToDateInputValue(iso: string, timeZone: string): string {
  return calendarDateString(new Date(iso), timeZone);
}
