import type { UserResponse } from "@/types";
import { ApiError } from "@api/apiError";

export const SESSION_RESTORE_TIMEOUT_MS = 8_000;

type SessionClient = {
  me(): Promise<{ user: UserResponse }>;
  clearSession(): Promise<void>;
};

export type SessionRestoreResult =
  | { status: "signedIn"; user: UserResponse }
  | { status: "signedOut" }
  | { status: "unavailable" };

export async function restoreSession(
  client: SessionClient,
  timeoutMs = SESSION_RESTORE_TIMEOUT_MS,
): Promise<SessionRestoreResult> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  try {
    const body = await Promise.race([
      client.me(),
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(
          () => reject(new ApiError("Session restore timed out", 0)),
          timeoutMs,
        );
      }),
    ]);

    return { status: "signedIn", user: body.user };
  } catch (error) {
    // Only the server rejecting the session may discard it; anything else can recover on retry.
    if (error instanceof ApiError && error.status === 401) {
      await client.clearSession();
      return { status: "signedOut" };
    }

    return { status: "unavailable" };
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  }
}
