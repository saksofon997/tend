import { describe, expect, it } from "bun:test";
import { DELETE as deleteEvent, PATCH as patchEvent } from "@/app/api/v1/activity/[eventId]/route";
import { GET as getActivity } from "@/app/api/v1/activity/route";
import { POST as register } from "@/app/api/v1/auth/register/route";
import { POST as tendItem } from "@/app/api/v1/items/[id]/tend/route";
import { POST as createItem } from "@/app/api/v1/items/route";
import { PUT as putSettings } from "@/app/api/v1/settings/route";
import { SESSION_COOKIE_NAME } from "@/lib/auth/constants";
import { validateSessionFromId } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import {
  createItemForUser,
  deleteItemsForUser,
  deleteUserByEmail,
  isDatabaseAvailable,
  tendEvents,
} from "@tend/db";
import { compareActivityEntries } from "@tend/domain";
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

  it("pages through more than 100 matching events without gaps or repeats", async () => {
    if (!(await isDatabaseAvailable())) {
      console.warn("Skipping: database not available");
      return;
    }

    const { email, userId, sessionId } = await registerTestUser();

    try {
      const database = getDb();
      const itemInput = { type: "want", rhythmDays: 7, status: "fresh" } as const;
      const tendedAt = new Date("2026-06-10T12:00:00.000Z");
      const plants = await createItemForUser(database, userId, {
        ...itemInput,
        name: "Water plants",
        lastTendedAt: new Date("2026-06-11T12:00:00.000Z"),
      });
      const other = await createItemForUser(database, userId, {
        ...itemInput,
        name: "Call a friend",
        lastTendedAt: tendedAt,
      });

      const sameMoment = Array.from({ length: 120 }, () => ({ itemId: plants.id, tendedAt }));
      const older = Array.from({ length: 5 }, (_, day) => ({
        itemId: plants.id,
        tendedAt: new Date(Date.UTC(2026, 4, day + 1)),
      }));
      await database.insert(tendEvents).values([...older, ...sameMoment]);
      await database.insert(tendEvents).values({ itemId: other.id, tendedAt });

      const pages: Array<Array<{ id: string; itemId: string; tendedAt: string }>> = [];
      let cursor: string | null = null;
      do {
        const query: string = cursor ? `&cursor=${cursor}` : "";
        const response = await getActivity(
          authedRequest(`http://localhost/api/v1/activity?q=plants&limit=42${query}`, sessionId),
        );
        expect(response.status).toBe(200);
        const page = (await response.json()) as {
          events: (typeof pages)[number];
          nextCursor: string | null;
        };
        pages.push(page.events);
        cursor = page.nextCursor;

        const removed = page.events.at(-1);
        if (pages.length === 1 && removed) {
          const deleteResponse = await deleteEvent(
            authedRequest(`http://localhost/api/v1/activity/${removed.id}`, sessionId, {
              method: "DELETE",
            }),
            { params: Promise.resolve({ eventId: removed.id }) },
          );
          expect(deleteResponse.status).toBe(200);
        }
      } while (cursor && pages.length < 10);

      const events = pages.flat();
      // 126 events in pages of exactly 42: the last full page must not offer another.
      expect(pages.map((page) => page.length)).toEqual([42, 42, 42]);
      expect(new Set(events.map((event) => event.id)).size).toBe(126);
      expect(events.every((event) => event.itemId === plants.id)).toBe(true);
      expect(events).toEqual([...events].sort(compareActivityEntries));
    } finally {
      await deleteItemsForUser(getDb(), userId);
      await deleteUserByEmail(getDb(), email);
    }
  });

  it("rejects a malformed cursor", async () => {
    if (!(await isDatabaseAvailable())) {
      console.warn("Skipping: database not available");
      return;
    }

    const { email, sessionId } = await registerTestUser();

    try {
      const response = await getActivity(
        authedRequest("http://localhost/api/v1/activity?cursor=nonsense", sessionId),
      );
      expect(response.status).toBe(400);
    } finally {
      await deleteUserByEmail(getDb(), email);
    }
  });

  it("rejects unauthenticated activity requests", async () => {
    const response = await getActivity(new Request("http://localhost/api/v1/activity"));
    expect(response.status).toBe(401);
  });
});
