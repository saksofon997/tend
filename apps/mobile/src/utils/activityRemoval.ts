import { t } from "@i18n";
import type { AlertButton, AlertOptions } from "react-native";

export function focusTargetAfterRemoval(eventIds: string[], removedId: string): string | null {
  const index = eventIds.indexOf(removedId);
  if (index === -1) {
    return null;
  }
  return eventIds[index + 1] ?? eventIds[index - 1] ?? null;
}

interface ConfirmActivityRemovalOptions {
  eventId: string;
  eventSummary: string;
  eventIds: string[];
  alert: (title: string, message: string, buttons: AlertButton[], options?: AlertOptions) => void;
  remove: (eventId: string) => Promise<void>;
  describeError: (error: unknown) => string;
  restoreFocus: (eventId: string | null) => void;
}

export function confirmActivityRemoval({
  eventId,
  eventSummary,
  eventIds,
  alert,
  remove,
  describeError,
  restoreFocus,
}: ConfirmActivityRemovalOptions) {
  const keep = () => restoreFocus(eventId);

  async function handleRemove() {
    const nextId = focusTargetAfterRemoval(eventIds, eventId);
    try {
      await remove(eventId);
      restoreFocus(nextId);
    } catch (error) {
      alert(
        t("errors.activity.delete"),
        describeError(error),
        [{ text: t("common.ok"), onPress: keep }],
        { cancelable: true, onDismiss: keep },
      );
    }
  }

  alert(
    t("activity.deleteConfirm.title"),
    `${eventSummary}\n\n${t("activity.deleteConfirm.message")}`,
    [
      { text: t("common.cancel"), style: "cancel", onPress: keep },
      { text: t("common.remove"), style: "destructive", onPress: handleRemove },
    ],
    { cancelable: true, onDismiss: keep },
  );
}
