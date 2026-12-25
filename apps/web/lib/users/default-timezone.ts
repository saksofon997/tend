import { browserTimeZone } from "@/lib/users/browser-timezone";

/** An account still on the UTC default takes the device's zone; any other saved zone is kept. */
export function zoneForAccount(savedZone: string, deviceZone: string): string {
  return savedZone === "UTC" ? deviceZone : savedZone;
}

export async function adoptDefaultTimeZone(
  deviceZone = browserTimeZone(),
): Promise<{ timeZone: string; changed: boolean }> {
  const response = await fetch("/api/v1/settings");
  if (!response.ok) {
    throw new Error("Settings could not be loaded");
  }

  const body = (await response.json()) as { settings: { timezone: string } };
  const savedZone = body.settings.timezone;
  const timeZone = zoneForAccount(savedZone, deviceZone);
  if (timeZone === savedZone) {
    return { timeZone, changed: false };
  }

  const update = await fetch("/api/v1/settings", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ timezone: timeZone }),
  });
  if (!update.ok) {
    throw new Error("Settings could not be saved");
  }

  return { timeZone, changed: true };
}
