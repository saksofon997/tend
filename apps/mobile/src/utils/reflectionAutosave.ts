import type { TendApi } from "@api/tendApi";
import { type ReflectionAutosave, ReflectionAutosaves } from "@tend/domain";
import type { AppStateStatic } from "react-native";

const autosaves = new ReflectionAutosaves();

export function reflectionAutosaveFor(
  userId: string,
  api: Pick<TendApi, "saveReflection">,
): ReflectionAutosave {
  return autosaves.forUser(userId, (entryDate, body) => api.saveReflection(entryDate, body));
}

export function flushReflectionEdits() {
  return autosaves.flushAll();
}

/** Returns a cleanup for leaving the screen, which saves whatever autosave has not sent yet. */
export function saveReflectionsOnLeave(
  autosave: ReflectionAutosave,
  appState: Pick<AppStateStatic, "addEventListener">,
) {
  const subscription = appState.addEventListener("change", (state) => {
    if (state === "active") {
      autosave.flush();
    } else {
      autosave.flushBeforeSuspend();
    }
  });

  return () => {
    subscription.remove();
    autosave.flush();
  };
}
