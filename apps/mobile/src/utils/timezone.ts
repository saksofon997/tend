import type { TendApi } from "@api/tendApi";
import { isValidTimeZone } from "@tend/domain";
import { storage } from "@utils/storage";

const TIMEZONE_AUTOSYNC_KEY = "tend.timezone.autosync";

export function deviceTimeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC";
}

export async function markTimezoneChosen() {
  await storage.setString(TIMEZONE_AUTOSYNC_KEY, "1");
}

export async function loadAccountTimeZone(api: TendApi) {
  await syncDefaultTimezone(api);
  const { settings } = await api.getSettings();
  return isValidTimeZone(settings.timezone) ? settings.timezone : "UTC";
}

export async function syncDefaultTimezone(api: TendApi) {
  const alreadySynced = await storage.getString(TIMEZONE_AUTOSYNC_KEY);
  if (alreadySynced) {
    return;
  }

  try {
    const response = await api.getSettings();
    const device = deviceTimeZone();
    if (response.settings.timezone === "UTC" && device !== "UTC") {
      await api.saveSettings({ timezone: device });
    }
    await markTimezoneChosen();
  } catch {
    // Retry on the next signed-in launch if settings are unreachable.
  }
}
