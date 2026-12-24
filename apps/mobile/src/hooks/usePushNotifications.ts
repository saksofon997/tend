import {
  clearScheduledPushNotifications,
  configurePushNotifications,
  disablePushNotifications,
  getStoredPushToken,
  getStoredPushTokenOwner,
  registerForPushNotifications,
  unregisterDevicePushToken,
} from "@api/pushNotifications";
import type { TendApi } from "@api/tendApi";
import { t } from "@i18n";
import { useCallback, useEffect, useRef, useState } from "react";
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
  savePushSubscription(token: string, platform: "ios" | "android"): Promise<unknown>;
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

  await api.savePushSubscription(token, platform);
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

export async function loadOwnedPushToken(userId: string): Promise<string | null> {
  const storedToken = await getStoredPushToken();
  if (!storedToken) {
    return null;
  }

  if ((await getStoredPushTokenOwner()) === userId) {
    return storedToken;
  }

  // Keep the stored token when this fails, so the next load tries again.
  try {
    await unregisterDevicePushToken();
    await disablePushNotifications();
  } catch {}
  return null;
}

/** Rejects when this device could still receive the account's reminders. */
export async function disconnectDeviceReminders(api: PushSubscriptionApi, userId: string) {
  const storedToken = await getStoredPushToken();
  if (!storedToken) {
    return;
  }

  if ((await getStoredPushTokenOwner()) === userId) {
    await api.deletePushSubscription(storedToken).catch(unregisterDevicePushToken);
  } else {
    await unregisterDevicePushToken();
  }

  await disablePushNotifications().catch(() => null);
}

export function usePushNotifications(api: TendApi, userId: string) {
  const initialSync = useRef<Promise<void>>(Promise.resolve());
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [registering, setRegistering] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function loadPushState() {
      await configurePushNotifications();
      const storedToken = await loadOwnedPushToken(userId);
      if (storedToken && !isNativePushToken(storedToken)) {
        await api.deletePushSubscription(storedToken).catch(() => null);
        await disablePushNotifications().catch(() => null);
        if (mounted) {
          setPushToken(null);
        }
        return;
      }

      if (mounted) {
        setPushToken(storedToken);
      }
      if (storedToken) {
        await api.savePushSubscription(storedToken, currentPushPlatform()).catch(() => null);
        await clearScheduledPushNotifications().catch(() => null);
      }
    }

    initialSync.current = loadPushState().catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [api, userId]);

  const register = useCallback(async () => {
    setRegistering(true);
    setStatusMessage(null);

    try {
      const previousToken = await getStoredPushToken();
      const result = await registerForPushNotifications(userId);
      if (result.status === "registered") {
        await saveRegisteredPushToken(api, result.token, previousToken);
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
      const storedToken = await getStoredPushToken();
      await deleteRegisteredPushToken(api, pushToken, storedToken);
      await disablePushNotifications();
      setPushToken(null);
      setStatusMessage(t("settings.notifications.disabled"));
    } catch {
      setStatusMessage(t("errors.notifications.disable"));
    } finally {
      setRegistering(false);
    }
  }, [api, pushToken]);

  const disconnect = useCallback(async () => {
    // A launch-time save still in flight would register the device again after removal.
    await initialSync.current;
    await disconnectDeviceReminders(api, userId);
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
