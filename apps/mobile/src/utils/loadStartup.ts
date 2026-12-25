import { TendApi } from "@api/tendApi";
import { LOCALE_STORAGE_KEY, type Locale } from "@i18n";
import { localeFromStorage } from "@utils/localePreference";
import { restoreSession } from "@utils/sessionRestore";
import { storage } from "@utils/storage";

export async function loadStartup(onLocaleLoaded: (locale: Locale) => void) {
  try {
    const locale = localeFromStorage(await storage.getString(LOCALE_STORAGE_KEY));
    if (locale) {
      onLocaleLoaded(locale);
    }

    const api = await TendApi.load();
    const session = api.hasSession ? await restoreSession(api) : null;
    const user = session?.status === "signedIn" ? session.user : null;
    const status = user ? await api.getOnboardingStatus().catch(() => ({ completed: true })) : null;

    return {
      api,
      user,
      needsOnboarding: status?.completed === false,
      sessionUnavailable: session?.status === "unavailable",
    };
  } catch {
    return null;
  }
}
