import { getLocale, t } from "@i18n";
import { isValidTimeZone } from "@tend/domain";
import { CITY_NAMES } from "@utils/timeZoneCityNames";
import { RENAMED_TIME_ZONE_IDS, TIME_ZONE_IDS } from "@utils/timeZoneIds";

const REGION_KEYS = {
  Africa: "settings.timezone.region.africa",
  America: "settings.timezone.region.america",
  Antarctica: "settings.timezone.region.antarctica",
  Arctic: "settings.timezone.region.arctic",
  Asia: "settings.timezone.region.asia",
  Atlantic: "settings.timezone.region.atlantic",
  Australia: "settings.timezone.region.australia",
  Europe: "settings.timezone.region.europe",
  Indian: "settings.timezone.region.indian",
  Pacific: "settings.timezone.region.pacific",
} as const;

const LEGACY_IDS = new Map(
  Object.entries(RENAMED_TIME_ZONE_IDS).map(([legacy, current]) => [current, legacy]),
);

export interface TimeZoneOption {
  id: string;
  city: string;
  region: string;
  searchText: string;
}

export interface TimeZoneRow extends TimeZoneOption {
  isSaved: boolean;
  isDevice: boolean;
}

function canonicalId(id: string) {
  return RENAMED_TIME_ZONE_IDS[id] ?? id;
}

export function isSameTimeZone(first: string | null, second: string | null) {
  return first !== null && second !== null && canonicalId(first) === canonicalId(second);
}

function normalizeSearch(value: string) {
  return value
    .toLowerCase()
    .replace(/đ/g, "dj")
    .normalize("NFD")
    .replace(/[^a-z0-9\s_/+·-]+/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function describeTimeZone(id: string): TimeZoneOption {
  const canonical = canonicalId(id);
  const [area, ...path] = canonical.split("/");
  const englishCity = (path.at(-1) ?? area).replace(/_/g, " ");
  const city = CITY_NAMES[getLocale()][canonical] ?? CITY_NAMES.en[canonical] ?? englishCity;
  const areaKey = REGION_KEYS[area as keyof typeof REGION_KEYS];
  const region =
    path.length === 0
      ? t("settings.timezone.region.universal")
      : [areaKey ? t(areaKey) : area, ...path.slice(0, -1)].join(" · ").replace(/_/g, " ");

  return {
    id,
    city,
    region,
    searchText: normalizeSearch(`${city} ${englishCity} ${region} ${canonical} ${id}`),
  };
}

// Older Android ICU data may only know a renamed zone by its former identifier.
function supportedId(id: string) {
  const legacy = LEGACY_IDS.get(id);
  return legacy && !isValidTimeZone(id) ? legacy : id;
}

export function listTimeZones(): TimeZoneOption[] {
  return TIME_ZONE_IDS.map((id) => describeTimeZone(supportedId(id))).sort((first, second) =>
    first.city.localeCompare(second.city),
  );
}

export function findTimeZones({
  zones,
  query,
  saved,
  device,
}: {
  zones: TimeZoneOption[];
  query: string;
  saved: string | null;
  device: string;
}): { pinned: TimeZoneRow[]; others: TimeZoneRow[] } {
  const terms = normalizeSearch(query).split(" ").filter(Boolean);
  const toRow = (zone: TimeZoneOption): TimeZoneRow => ({
    ...zone,
    isSaved: isSameTimeZone(zone.id, saved),
    isDevice: isSameTimeZone(zone.id, device),
  });
  const matches = (zone: TimeZoneOption) => terms.every((term) => zone.searchText.includes(term));

  const pinnedIds = saved && !isSameTimeZone(saved, device) ? [saved, device] : [device];
  const pinned = pinnedIds.map((id) => toRow(describeTimeZone(id))).filter((row) => matches(row));
  const others = zones
    .filter((zone) => !pinnedIds.some((id) => isSameTimeZone(id, zone.id)) && matches(zone))
    .map(toRow);

  if (terms.length > 0) {
    const startsWithQuery = (row: TimeZoneRow) =>
      normalizeSearch(row.city).startsWith(terms.join(" ")) ? 0 : 1;
    others.sort((first, second) => startsWithQuery(first) - startsWithQuery(second));
  }

  return { pinned, others };
}
