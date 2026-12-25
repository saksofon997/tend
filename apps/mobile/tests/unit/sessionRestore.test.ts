import { describe, expect, it } from "bun:test";
import { ApiError } from "../../src/services/apiError";
import type { UserResponse } from "../../src/types";
import { restoreSession } from "../../src/utils/sessionRestore";

type SessionClient = {
  me: () => Promise<{ user: UserResponse }>;
  clearSession: () => Promise<void>;
};

function createClient(overrides: Partial<SessionClient> = {}): SessionClient {
  return {
    me: async () => ({ user: { id: "u1", email: "a@b.com", displayName: "Alex" } }),
    clearSession: async () => {},
    ...overrides,
  };
}

describe("restoreSession", () => {
  it("returns the user when session restore succeeds", async () => {
    const session = await restoreSession(createClient(), 50);

    expect(session).toEqual({
      status: "signedIn",
      user: { id: "u1", email: "a@b.com", displayName: "Alex" },
    });
  });

  it("clears the session on unauthorized responses", async () => {
    let cleared = false;

    const session = await restoreSession(
      createClient({
        me: async () => {
          throw new ApiError("Unauthorized", 401);
        },
        clearSession: async () => {
          cleared = true;
        },
      }),
      50,
    );

    expect(session).toEqual({ status: "signedOut" });
    expect(cleared).toBe(true);
  });

  it.each([
    ["offline", new ApiError("Could not reach the server", 0)],
    ["rate limited", new ApiError("Too many requests", 429)],
    ["failing server", new ApiError("Something went wrong", 503)],
    ["unreadable response", new SyntaxError("Unexpected token <")],
  ])("keeps the session when startup is %s", async (_, failure) => {
    let cleared = false;

    const session = await restoreSession(
      createClient({
        me: async () => {
          throw failure;
        },
        clearSession: async () => {
          cleared = true;
        },
      }),
      50,
    );

    expect(session).toEqual({ status: "unavailable" });
    expect(cleared).toBe(false);
  });

  it("keeps the session through a slow startup and signs in on retry", async () => {
    let cleared = false;
    let delayMs = 60;
    const client = createClient({
      me: async () => {
        await Bun.sleep(delayMs);
        return { user: { id: "u1", email: "a@b.com", displayName: "Alex" } };
      },
      clearSession: async () => {
        cleared = true;
      },
    });

    const slow = await restoreSession(client, 20);
    delayMs = 0;
    const retried = await restoreSession(client, 20);

    expect(slow).toEqual({ status: "unavailable" });
    expect(retried.status).toBe("signedIn");
    expect(cleared).toBe(false);
  });
});
