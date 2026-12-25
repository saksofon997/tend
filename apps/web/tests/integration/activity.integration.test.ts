import { describe, expect, it } from "bun:test";
import { DELETE as deleteEvent, PATCH as patchEvent } from "@/app/api/v1/activity/[eventId]/route";
import { GET as getActivity } from "@/app/api/v1/activity/route";
import { POST as register } from "@/app/api/v1/auth/register/route";
import { GET as getItem, PATCH as patchItem } from "@/app/api/v1/items/[id]/route";
import { POST as tendItem } from "@/app/api/v1/items/[id]/tend/route";
import { POST as createItem } from "@/app/api/v1/items/route";
import { PUT as putSettings } from "@/app/api/v1/settings/route";
import { SESSION_COOKIE_NAME } from "@/lib/auth/constants";
import { validateSessionFromId } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { deleteItemsForUser, deleteUserByEmail, isDatabaseAvailable } from "@tend/db";
import { unsetEnv } from "../env";

function uniqueEmail(): string {
  return `activity-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
}

function getSessionIdFromResponse(response: Response): string | null {
  const cookies = response.headers.getSetCookie();
  const prefix = `${SESSION_COOKIE_NAME}=`;

  for (const cookie of cookies) {
    if (cookie.startsWith(prefix)) {
      return cookie.slice(prefix.length).split(";")[0] ?? null;
    }
  }

  return null;
}

async function registerTestUser() {
  unsetEnv("ALLOWED_EMAILS");

  const email = uniqueEmail();
  const password = "password123";

  const response = await register(
    new Request("http://localhost/api/v1/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName: "Activity Tester",
        email,
        password,
      }),
    }),
  );

  const sessionId = getSessionIdFromResponse(response);
  if (!sessionId) {
    throw new Error("Expected session cookie from register");
  }

  const session = await validateSessionFromId(sessionId);
  if (!session.user) {
    throw new Error("Expected registered user");
  }

  return { email, userId: session.user.id, sessionId };
}

function authedRequest(url: string, sessionId: string, init?: RequestInit) {
  return new Request(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Cookie: `${SESSION_COOKIE_NAME}=${sessionId}`,
      ...init?.headers,
    },
  });
}

describe("activity list integration", () => {
  it("lists recent tending events across items", async () => {
    if (!(await isDatabaseAvailable())) {
      console.warn("Skipping: database not available");
      return;
    }

    const { email, userId, sessionId } = await registerTestUser();

    try {
      const createResponse = await createItem(
        authedRequest("http://localhost/api/v1/items", sessionId, {
          method: "POST",
          body: JSON.stringify({
            name: "Water plants",
            type: "want",
            rhythmDays: 7,
          }),
        }),
      );
      expect(createResponse.status).toBe(201);
      const { item } = (await createResponse.json()) as { item: { id: string } };

      const tendResponse = await tendItem(
        authedRequest(`http://localhost/api/v1/items/${item.id}/tend`, sessionId, {
          method: "POST",
          body: JSON.stringify({}),
        }),
        { params: Promise.resolve({ id: item.id }) },
      );
      expect(tendResponse.status).toBe(200);

      const listResponse = await getActivity(
        authedRequest("http://localhost/api/v1/activity", sessionId),
      );
      expect(listResponse.status).toBe(200);

      const body = (await listResponse.json()) as {
        events: Array<{ itemName: string; itemId: string; itemType: string }>;
      };

      expect(body.events.length).toBeGreaterThanOrEqual(1);
      expect(body.events[0]?.itemName).toBe("Water plants");
      expect(body.events[0]?.itemId).toBe(item.id);
      expect(body.events[0]?.itemType).toBe("want");

      const filteredResponse = await getActivity(
        authedRequest("http://localhost/api/v1/activity?q=plants&type=want", sessionId),
      );
      expect(filteredResponse.status).toBe(200);
      const filtered = (await filteredResponse.json()) as { events: Array<{ itemId: string }> };
      expect(filtered.events[0]?.itemId).toBe(item.id);

      const missedResponse = await getActivity(
        authedRequest("http://localhost/api/v1/activity?q=plants&type=must", sessionId),
      );
      expect(missedResponse.status).toBe(200);
      const missed = (await missedResponse.json()) as { events: unknown[] };
      expect(missed.events).toEqual([]);
    } finally {
      await deleteItemsForUser(getDb(), userId);
      await deleteUserByEmail(getDb(), email);
    }
  });

  it("filters history by the user's timezone calendar day", async () => {
    if (!(await isDatabaseAvailable())) {
      console.warn("Skipping: database not available");
      return;
    }

    const { email, userId, sessionId } = await registerTestUser();

    try {
      const timezoneResponse = await putSettings(
        authedRequest("http://localhost/api/v1/settings", sessionId, {
          method: "PUT",
          body: JSON.stringify({ timezone: "Europe/Belgrade" }),
        }),
      );
      expect(timezoneResponse.status).toBe(200);

      const createResponse = await createItem(
        authedRequest("http://localhost/api/v1/items", sessionId, {
          method: "POST",
          body: JSON.stringify({
            name: "Water plants",
            type: "want",
            rhythmDays: 7,
          }),
        }),
      );
      expect(createResponse.status).toBe(201);
      const { item } = (await createResponse.json()) as { item: { id: string } };

      const tendResponse = await tendItem(
        authedRequest(`http://localhost/api/v1/items/${item.id}/tend`, sessionId, {
          method: "POST",
          body: JSON.stringify({ tendedAt: "2026-08-01T22:30:00.000Z" }),
        }),
        { params: Promise.resolve({ id: item.id }) },
      );
      expect(tendResponse.status).toBe(200);

      const localDayResponse = await getActivity(
        authedRequest("http://localhost/api/v1/activity?from=2026-08-02&to=2026-08-02", sessionId),
      );
      expect(localDayResponse.status).toBe(200);
      const localDay = (await localDayResponse.json()) as { events: Array<{ itemId: string }> };
      expect(localDay.events).toHaveLength(1);
      expect(localDay.events[0]?.itemId).toBe(item.id);

      const utcDayResponse = await getActivity(
        authedRequest("http://localhost/api/v1/activity?from=2026-08-01&to=2026-08-01", sessionId),
      );
      expect(utcDayResponse.status).toBe(200);
      const utcDay = (await utcDayResponse.json()) as { events: unknown[] };
      expect(utcDay.events).toEqual([]);
    } finally {
      await deleteItemsForUser(getDb(), userId);
      await deleteUserByEmail(getDb(), email);
    }
  });

  it("rejects unauthenticated activity requests", async () => {
    const response = await getActivity(new Request("http://localhost/api/v1/activity"));
    expect(response.status).toBe(401);
  });
});

describe("chosen calendar days in the account time zone", () => {
  it("keeps the chosen day in Auckland through capture, item edit and event edit", async () => {
    if (!(await isDatabaseAvailable())) {
      console.warn("Skipping: database not available");
      return;
    }

    const timeZone = "Pacific/Auckland";
    const { email, userId, sessionId } = await registerTestUser();

    async function readItem(id: string) {
      const response = await getItem(
        authedRequest(`http://localhost/api/v1/items/${id}`, sessionId),
        { params: Promise.resolve({ id }) },
      );
      return (await response.json()) as {
        recentEvents: Array<{ id: string }>;
        regularity: { tendedDates: string[] };
      };
    }

    try {
      await putSettings(
        authedRequest("http://localhost/api/v1/settings", sessionId, {
          method: "PUT",
          body: JSON.stringify({ timezone: timeZone }),
        }),
      );

      const createResponse = await createItem(
        authedRequest("http://localhost/api/v1/items", sessionId, {
          method: "POST",
          body: JSON.stringify({
            name: "Water plants",
            type: "want",
            rhythmDays: 7,
            lastTendedOn: "2025-12-24",
          }),
        }),
      );
      expect(createResponse.status).toBe(201);
      const { item } = (await createResponse.json()) as { item: { id: string } };
      expect((await readItem(item.id)).regularity.tendedDates).toEqual(["2025-12-24"]);

      const patchItemResponse = await patchItem(
        authedRequest(`http://localhost/api/v1/items/${item.id}`, sessionId, {
          method: "PATCH",
          body: JSON.stringify({ lastTendedOn: "2025-09-28" }),
        }),
        { params: Promise.resolve({ id: item.id }) },
      );
      expect(patchItemResponse.status).toBe(200);
      const edited = await readItem(item.id);
      expect(edited.regularity.tendedDates).toEqual(["2025-09-28"]);

      const eventId = edited.recentEvents[0]?.id as string;
      const patchEventResponse = await patchEvent(
        authedRequest(`http://localhost/api/v1/activity/${eventId}`, sessionId, {
          method: "PATCH",
          body: JSON.stringify({ tendedOn: "2025-04-06" }),
        }),
        { params: Promise.resolve({ eventId }) },
      );
      expect(patchEventResponse.status).toBe(200);
      expect((await readItem(item.id)).regularity.tendedDates).toEqual(["2025-04-06"]);

      const tendResponse = await tendItem(
        authedRequest(`http://localhost/api/v1/items/${item.id}/tend`, sessionId, {
          method: "POST",
          body: JSON.stringify({ tendedOn: "2025-12-24" }),
        }),
        { params: Promise.resolve({ id: item.id }) },
      );
      expect(tendResponse.status).toBe(200);
      expect((await readItem(item.id)).regularity.tendedDates).toEqual([
        "2025-04-06",
        "2025-12-24",
      ]);

      const invalidResponse = await patchEvent(
        authedRequest(`http://localhost/api/v1/activity/${eventId}`, sessionId, {
          method: "PATCH",
          body: JSON.stringify({ tendedOn: "2025-02-30" }),
        }),
        { params: Promise.resolve({ eventId }) },
      );
      expect(invalidResponse.status).toBe(400);
    } finally {
      await deleteItemsForUser(getDb(), userId);
      await deleteUserByEmail(getDb(), email);
    }
  });
});
