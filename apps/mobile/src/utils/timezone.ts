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

/** An account still on the UTC default takes the device's zone; any other saved zone is kept. */
export async function adoptDefaultTimeZone(api: TendApi, deviceZone = deviceTimeZone()) {
  const { settings } = await api.getSettings();
  if (settings.timezone !== "UTC" || deviceZone === "UTC") {
    return settings.timezone;
  }

  await api.saveSettings({ timezone: deviceZone });
  return deviceZone;
}

export async function loadAccountTimeZone(api: TendApi) {
  await syncDefaultTimezone(api);
  const { settings } = await api.getSettings();
  return isValidTimeZone(settings.timezone) ? settings.timezone : "UTC";
}

export async function syncDefaultTimezone(api: TendApi) {
  try {
    const alreadySynced = await storage.getString(TIMEZONE_AUTOSYNC_KEY);
    if (alreadySynced) {
      return;
    }

    await adoptDefaultTimeZone(api);
    await markTimezoneChosen();
  } catch {
    // Retry on the next signed-in launch if storage or settings are unavailable.
  }
}
