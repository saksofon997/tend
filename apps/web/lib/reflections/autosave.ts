import type { ReflectionResponse } from "@/lib/reflections/serialize";
import { EXPECTED_USER_HEADER, type ReflectionAutosave, ReflectionAutosaves } from "@tend/domain";

const REQUEST_TIMEOUT_MS = 10_000;

const browserAutosaves = new ReflectionAutosaves();

async function putReflection(userId: string, entryDate: string, body: string) {
  const response = await fetch(`/api/v1/reflections/${entryDate}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", [EXPECTED_USER_HEADER]: userId },
    body: JSON.stringify({ body }),
    // Lets the save finish after the tab is closed or the page is replaced.
    keepalive: true,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error("save-failed");
  }
}

export async function listReflections(userId: string): Promise<ReflectionResponse[]> {
  const response = await fetch("/api/v1/reflections", {
    cache: "no-store",
    headers: { [EXPECTED_USER_HEADER]: userId },
  });
  if (!response.ok) {
    throw new Error("load-failed");
  }
  const payload = (await response.json()) as { entries: ReflectionResponse[] };
  return payload.entries;
}

export function reflectionAutosaveFor(userId: string): ReflectionAutosave {
  // Server module state is shared by every visitor, so rendering there must not register anyone.
  const autosaves = typeof window === "undefined" ? new ReflectionAutosaves() : browserAutosaves;
  return autosaves.open(userId, (entryDate, body) => putReflection(userId, entryDate, body));
}

export function flushReflectionsForSignOut() {
  return browserAutosaves.flushForSignOut();
}

/** Returns a cleanup for leaving the route, which saves whatever autosave has not sent yet. */
export function saveReflectionsOnLeave(
  autosave: ReflectionAutosave,
  page: Pick<Document, "addEventListener" | "removeEventListener" | "visibilityState">,
  browserWindow: Pick<Window, "addEventListener" | "removeEventListener">,
) {
  function handleVisibilityChange() {
    if (page.visibilityState === "hidden") {
      autosave.flushBeforeSuspend();
    } else {
      autosave.flush();
    }
  }

  function handlePageHide() {
    autosave.flushBeforeSuspend();
  }

  page.addEventListener("visibilitychange", handleVisibilityChange);
  browserWindow.addEventListener("pagehide", handlePageHide);

  return () => {
    page.removeEventListener("visibilitychange", handleVisibilityChange);
    browserWindow.removeEventListener("pagehide", handlePageHide);
    autosave.flush();
  };
}
