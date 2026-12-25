import { ApiError } from "@api/apiError";
import {
  clearScheduledPushNotifications,
  configurePushNotifications,
  disablePushNotifications,
  getStoredPushToken,
  getStoredPushTokenOwner,
  registerForPushNotifications,
  setStoredPushTokenOwner,
  unregisterDevicePushToken,
} from "@api/pushNotifications";
import type { TendApi } from "@api/tendApi";
import { type Locale, getLocale, t } from "@i18n";
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";

const LEGACY_EXPO_PUSH_TOKEN_PATTERN = /^(ExponentPushToken|ExpoPushToken)\[[\w-]+\]$/;

export function isLegacyExpoPushToken(token: string): boolean {
  return LEGACY_EXPO_PUSH_TOKEN_PATTERN.test(token);
}

export function isNativePushToken(token: string): boolean {
  return (
    token.length >= 10 &&
    token.length <= 4096 &&
    !/\s/u.test(token) &&
    !isLegacyExpoPushToken(token)
  );
}

function currentPushPlatform(): "ios" | "android" {
  return Platform.OS === "ios" ? "ios" : "android";
}

interface PushSubscriptionApi {
  deletePushSubscription(token: string): Promise<unknown>;
  savePushSubscription(
    token: string,
    platform: "ios" | "android",
    locale: Locale,
  ): Promise<unknown>;
}

interface PushOwnershipApi extends PushSubscriptionApi {
  listPushSubscriptions(): Promise<{ subscriptions: Array<{ token: string }> }>;
}

export async function saveRegisteredPushToken(
  api: PushSubscriptionApi,
  token: string,
  previousToken: string | null,
  platform: "ios" | "android" = currentPushPlatform(),
) {
  if (previousToken && previousToken !== token) {
    await api.deletePushSubscription(previousToken).catch(() => null);
  }

  await api.savePushSubscription(token, platform, getLocale());
}

export async function deleteRegisteredPushToken(
  api: PushSubscriptionApi,
  pushToken: string | null,
  storedToken: string | null,
) {
  const tokenToDelete = pushToken ?? storedToken;
  if (tokenToDelete) {
    await api.deletePushSubscription(tokenToDelete);
  }
}

let pushTokenQueue: Promise<unknown> = Promise.resolve();

/**
 * Settings unmounts on every tab change while its requests keep running. A save that finished
 * after sign-out's delete would register the device again, and a slow one could restore an
 * older language, so token work runs one at a time.
 */
function enqueuePushTokenWork<T>(work: () => Promise<T>): Promise<T> {
  const result = pushTokenQueue.then(work);
  pushTokenQueue = result.catch(() => undefined);
  return result;
}

/** Tokens stored by versions up to 0.4.0 have no owner, so the server decides whose they are. */
async function resolveStoredTokenOwnership(
  api: PushOwnershipApi,
  userId: string,
  storedToken: string,
): Promise<"mine" | "other" | "unknown"> {
  const owner = await getStoredPushTokenOwner();
  if (owner) {
    return owner === userId ? "mine" : "other";
  }

  try {
    const { subscriptions } = await api.listPushSubscriptions();
    if (!subscriptions.some(({ token }) => token === storedToken)) {
      return "other";
    }
  } catch {
    return "unknown";
  }

  await setStoredPushTokenOwner(userId);
  return "mine";
}

async function loadOwnedPushToken(api: PushOwnershipApi, userId: string): Promise<string | null> {
  const storedToken = await getStoredPushToken();
  if (!storedToken) {
    return null;
  }

  const ownership = await resolveStoredTokenOwnership(api, userId, storedToken);
  if (ownership === "mine") {
    return storedToken;
  }

  if (ownership === "other") {
    // Keep the stored token when this fails, so the next load tries again.
    try {
      await unregisterDevicePushToken();
      await disablePushNotifications();
    } catch {}
  }
  return null;
}

export function claimStoredPushToken(api: PushOwnershipApi, userId: string) {
  return enqueuePushTokenWork(() => loadOwnedPushToken(api, userId));
}

export function syncStoredPushToken(
  api: PushOwnershipApi,
  userId: string,
  onLoaded: (token: string | null) => void = () => undefined,
) {
  return enqueuePushTokenWork(async () => {
    const storedToken = await loadOwnedPushToken(api, userId);
    if (storedToken && !isNativePushToken(storedToken)) {
      await api.deletePushSubscription(storedToken).catch(() => null);
      await disablePushNotifications().catch(() => null);
      onLoaded(null);
      return;
    }

    onLoaded(storedToken);
    if (storedToken) {
      await api
        .savePushSubscription(storedToken, currentPushPlatform(), getLocale())
        .catch(() => null);
      await clearScheduledPushNotifications().catch(() => null);
    }
  }).catch(() => undefined);
}

/** Rejects, keeping the stored token for a retry, unless this device is disconnected. */
export function disconnectDeviceReminders(api: PushSubscriptionApi, userId: string) {
  return enqueuePushTokenWork(async () => {
    const storedToken = await getStoredPushToken();
    if (!storedToken) {
      return;
    }

    const owner = await getStoredPushTokenOwner();
    let mustInvalidateToken = owner !== userId;

    if (!owner || owner === userId) {
      try {
        await api.deletePushSubscription(storedToken);
      } catch (error) {
        // An expired session can never confirm the delete. Invalidating the token stops
        // delivery, and the reminder job drops the row once FCM rejects it.
        if (!(error instanceof ApiError && error.status === 401)) {
          throw error;
        }
        mustInvalidateToken = true;
      }
    }

    if (mustInvalidateToken) {
      await unregisterDevicePushToken();
    }

    await disablePushNotifications().catch(() => null);
  });
}

export function usePushNotifications(api: TendApi, userId: string) {
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [registering, setRegistering] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function loadPushState() {
      await configurePushNotifications();
      if (!mounted) {
        return;
      }
      await syncStoredPushToken(api, userId, (token) => {
        if (mounted) {
          setPushToken(token);
        }
      });
    }

    void loadPushState().catch(() => null);
    return () => {
      mounted = false;
    };
  }, [api, userId]);

  const register = useCallback(async () => {
    setRegistering(true);
    setStatusMessage(null);

    try {
      const result = await enqueuePushTokenWork(async () => {
        const previousToken = await getStoredPushToken();
        const registration = await registerForPushNotifications(userId);
        if (registration.status === "registered") {
          await saveRegisteredPushToken(api, registration.token, previousToken);
        }
        return registration;
      });
      if (result.status === "registered") {
        await clearScheduledPushNotifications().catch(() => null);
        setPushToken(result.token);
        setStatusMessage(t("settings.notifications.enabled"));
      } else {
        setPushToken(null);
        setStatusMessage(result.reason);
      }
    } catch {
      setStatusMessage(t("errors.notifications.enable"));
    } finally {
      setRegistering(false);
    }
  }, [api, userId]);

  const disable = useCallback(async () => {
    setRegistering(true);
    setStatusMessage(null);

    try {
      await enqueuePushTokenWork(async () => {
        const storedToken = await getStoredPushToken();
        await deleteRegisteredPushToken(api, pushToken, storedToken);
        await disablePushNotifications();
      });
      setPushToken(null);
      setStatusMessage(t("settings.notifications.disabled"));
    } catch {
      setStatusMessage(t("errors.notifications.disable"));
    } finally {
      setRegistering(false);
    }
  }, [api, pushToken]);

  const disconnect = useCallback(async () => {
    await disconnectDeviceReminders(api, userId);
    setPushToken(null);
  }, [api, userId]);

  return {
    disable,
    disconnect,
    pushToken,
    register,
    registering,
    statusMessage,
  };
}
