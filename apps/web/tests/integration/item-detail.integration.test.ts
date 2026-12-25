import { describe, expect, it } from "bun:test";
import { DELETE as deleteEvent, PATCH as patchEvent } from "@/app/api/v1/activity/[eventId]/route";
import { POST as register } from "@/app/api/v1/auth/register/route";
import { DELETE as deleteItemDay } from "@/app/api/v1/items/[id]/days/[date]/route";
import { GET as getItem, PATCH as patchItem } from "@/app/api/v1/items/[id]/route";
import { POST as tendItem } from "@/app/api/v1/items/[id]/tend/route";
import { POST as createItem } from "@/app/api/v1/items/route";
import { SESSION_COOKIE_NAME } from "@/lib/auth/constants";
import { validateSessionFromId } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import {
  type Database,
  ITEM_EVENT_LIST_LIMIT,
  createItemForUser,
  deleteItemEventsOnDayForUser,
  deleteItemsForUser,
  deleteUserByEmail,
  getEventsForItem,
  getItemForUser,
  isDatabaseAvailable,
  tendEvents,
  tendItemForUser,
  updateUserTimezone,
} from "@tend/db";
import { calendarDateString, shiftCalendarDate } from "@tend/domain";
import { unsetEnv } from "../env";

function uniqueEmail(): string {
  return `detail-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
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
        displayName: "Detail Tester",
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

describe("item detail and activity integration", () => {
  it("returns item detail, edits item, and corrects tend events", async () => {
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
            name: "Bed sheets",
            type: "must",
            rhythmDays: 7,
            lifeArea: "household",
            lastTendedAt: "2026-06-01T12:00:00.000Z",
          }),
        }),
      );

      expect(createResponse.status).toBe(201);
      const created = (await createResponse.json()) as { item: { id: string; name: string } };

      const detailResponse = await getItem(
        authedRequest(`http://localhost/api/v1/items/${created.item.id}`, sessionId),
        { params: Promise.resolve({ id: created.item.id }) },
      );
      expect(detailResponse.status).toBe(200);
      const detail = (await detailResponse.json()) as {
        item: { name: string; status: string };
        recentEvents: Array<{ id: string }>;
        regularity: { tendedDayCount: number; tendedDates: string[] };
      };
      expect(detail.item.name).toBe("Bed sheets");
      expect(detail.recentEvents.length).toBeGreaterThan(0);
      expect(detail.regularity.tendedDayCount).toBeGreaterThan(0);
      expect(detail.regularity.tendedDates.length).toBeGreaterThan(0);

      const patchResponse = await patchItem(
        authedRequest(`http://localhost/api/v1/items/${created.item.id}`, sessionId, {
          method: "PATCH",
          body: JSON.stringify({ name: "Sheets" }),
        }),
        { params: Promise.resolve({ id: created.item.id }) },
      );
      expect(patchResponse.status).toBe(200);
      const patched = (await patchResponse.json()) as { item: { name: string } };
      expect(patched.item.name).toBe("Sheets");

      const tendResponse = await tendItem(
        authedRequest(`http://localhost/api/v1/items/${created.item.id}/tend`, sessionId, {
          method: "POST",
          body: JSON.stringify({ tendedAt: "2026-06-14T12:00:00.000Z" }),
        }),
        { params: Promise.resolve({ id: created.item.id }) },
      );
      expect(tendResponse.status).toBe(200);
      const tended = (await tendResponse.json()) as { event: { id: string } };

      const correctedResponse = await patchEvent(
        authedRequest(`http://localhost/api/v1/activity/${tended.event.id}`, sessionId, {
          method: "PATCH",
          body: JSON.stringify({ tendedAt: "2026-06-13T12:00:00.000Z" }),
        }),
        { params: Promise.resolve({ eventId: tended.event.id }) },
      );
      expect(correctedResponse.status).toBe(200);
      const corrected = (await correctedResponse.json()) as {
        item: { lastTendedAt: string };
        event: { tendedAt: string };
      };
      expect(corrected.event.tendedAt).toBe("2026-06-13T12:00:00.000Z");
      expect(corrected.item.lastTendedAt).toBe("2026-06-13T12:00:00.000Z");

      const deleteResponse = await deleteEvent(
        authedRequest(`http://localhost/api/v1/activity/${tended.event.id}`, sessionId, {
          method: "DELETE",
        }),
        { params: Promise.resolve({ eventId: tended.event.id }) },
      );
      expect(deleteResponse.status).toBe(200);
      const deleted = (await deleteResponse.json()) as { item: { lastTendedAt: string } };
      expect(deleted.item.lastTendedAt).toBe("2026-06-01T12:00:00.000Z");
    } finally {
      await deleteItemsForUser(getDb(), userId);
      await deleteUserByEmail(getDb(), email);
    }
  });

  it("keeps the calendar in step when the edit form changes last tended", async () => {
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
            rhythmDays: 3,
            lastTendedAt: "2026-06-10T08:15:00.000Z",
          }),
        }),
      );
      const { item } = (await createResponse.json()) as { item: { id: string } };
      const params = { params: Promise.resolve({ id: item.id }) };
      const url = `http://localhost/api/v1/items/${item.id}`;

      async function editLastTended(lastTendedAt: string) {
        const response = await patchItem(
          authedRequest(url, sessionId, {
            method: "PATCH",
            body: JSON.stringify({ name: "Water the plants", lastTendedAt }),
          }),
          params,
        );
        expect(response.status).toBe(200);

        const detail = await getItem(authedRequest(url, sessionId), params);
        return (await detail.json()) as {
          item: { lastTendedAt: string };
          regularity: { tendedDates: string[] };
        };
      }

      const renamed = await editLastTended("2026-06-10T12:00:00.000Z");
      expect(renamed.item.lastTendedAt).toBe("2026-06-10T08:15:00.000Z");
      expect(renamed.regularity.tendedDates).toEqual(["2026-06-10"]);

      const later = await editLastTended("2026-06-14T12:00:00.000Z");
      expect(later.item.lastTendedAt).toBe("2026-06-14T12:00:00.000Z");
      expect(later.regularity.tendedDates).toEqual(["2026-06-10", "2026-06-14"]);

      const earlier = await editLastTended("2026-06-12T12:00:00.000Z");
      expect(earlier.item.lastTendedAt).toBe("2026-06-12T12:00:00.000Z");
      expect(earlier.regularity.tendedDates).toEqual(["2026-06-10", "2026-06-12"]);
    } finally {
      await deleteItemsForUser(getDb(), userId);
      await deleteUserByEmail(getDb(), email);
    }
  });

  it("keeps the earliest marks and the total when history passes 2,000 events", async () => {
    if (!(await isDatabaseAvailable())) {
      console.warn("Skipping: database not available");
      return;
    }

    const { email, userId, sessionId } = await registerTestUser();

    try {
      const database = getDb();
      await updateUserTimezone(database, userId, "Europe/Belgrade");

      const firstDay = "2020-01-10";
      const days = Array.from({ length: 2001 }, (_, index) => shiftCalendarDate(firstDay, index));
      const lastDay = days[days.length - 1];

      const createResponse = await createItem(
        authedRequest("http://localhost/api/v1/items", sessionId, {
          method: "POST",
          body: JSON.stringify({
            name: "Morning walk",
            type: "want",
            rhythmDays: 1,
            lastTendedAt: `${lastDay}T12:00:00.000Z`,
          }),
        }),
      );
      const { item } = (await createResponse.json()) as { item: { id: string } };

      const repeatsOnLastDay = Array.from({ length: 30 }, (_, minute) => ({
        itemId: item.id,
        tendedAt: new Date(`${lastDay}T10:${String(minute).padStart(2, "0")}:00.000Z`),
      }));
      await database.insert(tendEvents).values([
        ...days.slice(0, -1).map((day) => ({
          itemId: item.id,
          tendedAt: new Date(`${day}T12:00:00.000Z`),
        })),
        ...repeatsOnLastDay,
        // 00:30 on the first day in Belgrade, still the day before in UTC.
        { itemId: item.id, tendedAt: new Date("2020-01-09T23:30:00.000Z") },
      ]);

      const response = await getItem(
        authedRequest(`http://localhost/api/v1/items/${item.id}`, sessionId),
        { params: Promise.resolve({ id: item.id }) },
      );
      expect(response.status).toBe(200);
      const detail = (await response.json()) as {
        recentEvents: Array<{ tendedAt: string }>;
        regularity: { tendedDayCount: number; tendedDates: string[]; typicalGapDays: number };
      };

      expect(detail.regularity.tendedDayCount).toBe(2001);
      expect(detail.regularity.typicalGapDays).toBe(1);
      expect(detail.regularity.tendedDates.filter((date) => date.startsWith("2020-01"))).toEqual(
        days.slice(0, 22),
      );
      expect(detail.regularity.tendedDates).toEqual(days);

      expect(detail.recentEvents).toHaveLength(20);
      expect(detail.recentEvents[0]?.tendedAt).toBe(`${lastDay}T12:00:00.000Z`);
      expect(detail.recentEvents[19]?.tendedAt).toBe(`${lastDay}T10:11:00.000Z`);
    } finally {
      await deleteItemsForUser(getDb(), userId);
      await deleteUserByEmail(getDb(), email);
    }
  });

  it("keeps history when last tended is cleared with null", async () => {
    if (!(await isDatabaseAvailable())) {
      console.warn("Skipping: database not available");
      return;
    }

    const { email, userId, sessionId } = await registerTestUser();

    try {
      const tendedAt = new Date().toISOString();
      const createResponse = await createItem(
        authedRequest("http://localhost/api/v1/items", sessionId, {
          method: "POST",
          body: JSON.stringify({
            name: "Call home",
            type: "want",
            rhythmDays: 7,
            lastTendedAt: tendedAt,
          }),
        }),
      );
      const { item } = (await createResponse.json()) as { item: { id: string } };
      const params = { params: Promise.resolve({ id: item.id }) };
      const url = `http://localhost/api/v1/items/${item.id}`;

      async function clearLastTended() {
        const response = await patchItem(
          authedRequest(url, sessionId, {
            method: "PATCH",
            body: JSON.stringify({ lastTendedAt: null }),
          }),
          params,
        );
        expect(response.status).toBe(200);
        const patched = (await response.json()) as {
          item: { lastTendedAt: string | null; status: string };
        };
        const stored = await getItemForUser(getDb(), userId, item.id);
        expect<string | undefined>(stored?.status).toBe(patched.item.status);
        expect(stored?.lastTendedAt?.toISOString() ?? null).toBe(patched.item.lastTendedAt);
        return patched.item;
      }

      async function readDetail() {
        const response = await getItem(authedRequest(url, sessionId), params);
        return (await response.json()) as {
          recentEvents: Array<{ id: string; tendedAt: string }>;
        };
      }

      const cleared = await clearLastTended();
      expect(cleared.lastTendedAt).toBe(tendedAt);
      expect(cleared.status).toBe("fresh");

      const { recentEvents } = await readDetail();
      expect(recentEvents.map((event) => event.tendedAt)).toEqual([tendedAt]);

      const [event] = recentEvents;
      if (!event) {
        throw new Error("Expected the initial tend event");
      }
      await deleteEvent(
        authedRequest(`http://localhost/api/v1/activity/${event.id}`, sessionId, {
          method: "DELETE",
        }),
        { params: Promise.resolve({ eventId: event.id }) },
      );

      const empty = await clearLastTended();
      expect(empty.lastTendedAt).toBeNull();
      expect(empty.status).toBe("needs_attention");
      expect((await readDetail()).recentEvents).toEqual([]);
    } finally {
      await deleteItemsForUser(getDb(), userId);
      await deleteUserByEmail(getDb(), email);
    }
  });
});

const TIME_ZONE = "Europe/Belgrade";
const OLDEST_DAY = "2026-05-01";

async function createLoggedItem(userId: string, tendedAt: string[]) {
  const [first, ...rest] = tendedAt.map((value) => new Date(value));
  if (!first) {
    throw new Error("Expected at least one tend");
  }

  await updateUserTimezone(getDb(), userId, TIME_ZONE);
  const item = await createItemForUser(getDb(), userId, {
    name: "Water plants",
    type: "want",
    rhythmDays: 3,
    lastTendedAt: first,
    status: "fresh",
  });
  for (const date of rest) {
    await tendItemForUser(getDb(), userId, item.id, date, "fresh");
  }
  return item;
}

function laterDays(count: number): string[] {
  return Array.from(
    { length: count },
    (_, index) => `${shiftCalendarDate(OLDEST_DAY, index + 1)}T10:00:00.000Z`,
  );
}

async function fetchDetail(itemId: string, sessionId: string) {
  const response = await getItem(
    authedRequest(`http://localhost/api/v1/items/${itemId}`, sessionId),
    { params: Promise.resolve({ id: itemId }) },
  );
  return (await response.json()) as {
    item: { lastTendedAt: string | null };
    recentEvents: Array<{ tendedAt: string }>;
    regularity: { tendedDates: string[]; tendedDayEventCounts: Record<string, number> };
  };
}

function removeDay(itemId: string, date: string, sessionId: string) {
  return deleteItemDay(
    authedRequest(`http://localhost/api/v1/items/${itemId}/days/${date}`, sessionId, {
      method: "DELETE",
    }),
    { params: Promise.resolve({ id: itemId, date }) },
  );
}

function onOldestDay(tendedAt: Date | string): boolean {
  return calendarDateString(new Date(tendedAt), TIME_ZONE) === OLDEST_DAY;
}

/** Runs real transactions whose item update fails, after the events were deleted. */
function databaseFailingOnUpdate(): Database {
  const database = getDb();
  return new Proxy(database, {
    get(target, property) {
      if (property !== "transaction") {
        return Reflect.get(target, property);
      }
      return (run: Parameters<Database["transaction"]>[0]) =>
        target.transaction((tx) =>
          run(
            new Proxy(tx, {
              get(inner, innerProperty) {
                if (innerProperty === "update") {
                  return () => {
                    throw new Error("Update failed");
                  };
                }
                const value = Reflect.get(inner, innerProperty);
                return typeof value === "function" ? value.bind(inner) : value;
              },
            }),
          ),
        );
    },
  });
}

describe("removing a calendar day", () => {
  it("removes the oldest of 21 days, which the recent events leave out", async () => {
    if (!(await isDatabaseAvailable())) {
      console.warn("Skipping: database not available");
      return;
    }

    const { email, userId, sessionId } = await registerTestUser();

    try {
      const item = await createLoggedItem(userId, [
        `${OLDEST_DAY}T10:00:00.000Z`,
        ...laterDays(ITEM_EVENT_LIST_LIMIT),
      ]);

      const before = await fetchDetail(item.id, sessionId);
      expect(before.regularity.tendedDates).toHaveLength(21);
      expect(before.regularity.tendedDates[0]).toBe(OLDEST_DAY);
      expect(before.recentEvents.some((event) => onOldestDay(event.tendedAt))).toBe(false);

      const response = await removeDay(item.id, OLDEST_DAY, sessionId);
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ deletedEvents: 1 });

      const after = await fetchDetail(item.id, sessionId);
      expect(after.regularity.tendedDates).toEqual(before.regularity.tendedDates.slice(1));
      expect(after.item.lastTendedAt).toBe(before.item.lastTendedAt);
    } finally {
      await deleteItemsForUser(getDb(), userId);
      await deleteUserByEmail(getDb(), email);
    }
  });

  it("removes a whole account-local day that spans the recent events cutoff", async () => {
    if (!(await isDatabaseAvailable())) {
      console.warn("Skipping: database not available");
      return;
    }

    const { email, userId, sessionId } = await registerTestUser();

    try {
      const dayBefore = "2026-04-30T21:59:59.999Z";
      const dayAfter = "2026-05-01T22:00:00.000Z";
      const item = await createLoggedItem(userId, [
        dayBefore,
        "2026-04-30T22:00:00.000Z",
        "2026-05-01T10:00:00.000Z",
        "2026-05-01T21:59:59.999Z",
        dayAfter,
        ...laterDays(ITEM_EVENT_LIST_LIMIT - 2),
      ]);

      const before = await fetchDetail(item.id, sessionId);
      expect(before.recentEvents.filter((event) => onOldestDay(event.tendedAt))).toHaveLength(1);
      expect(before.regularity.tendedDayEventCounts[OLDEST_DAY]).toBe(3);

      const response = await removeDay(item.id, OLDEST_DAY, sessionId);
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ deletedEvents: 3 });

      const remaining = await getEventsForItem(getDb(), userId, item.id);
      const instants = remaining.map((event) => event.tendedAt.toISOString());
      expect(instants).toHaveLength(ITEM_EVENT_LIST_LIMIT);
      expect(instants).toContain(dayBefore);
      expect(instants).toContain(dayAfter);
      expect(remaining.some((event) => onOldestDay(event.tendedAt))).toBe(false);

      const repeated = await removeDay(item.id, OLDEST_DAY, sessionId);
      expect(repeated.status).toBe(200);
      expect(await repeated.json()).toMatchObject({ deletedEvents: 0 });
    } finally {
      await deleteItemsForUser(getDb(), userId);
      await deleteUserByEmail(getDb(), email);
    }
  });

  it("clears last tended when the only day is removed", async () => {
    if (!(await isDatabaseAvailable())) {
      console.warn("Skipping: database not available");
      return;
    }

    const { email, userId, sessionId } = await registerTestUser();

    try {
      const item = await createLoggedItem(userId, [`${OLDEST_DAY}T10:00:00.000Z`]);

      const response = await removeDay(item.id, OLDEST_DAY, sessionId);
      expect(await response.json()).toMatchObject({
        item: { lastTendedAt: null },
        deletedEvents: 1,
      });
    } finally {
      await deleteItemsForUser(getDb(), userId);
      await deleteUserByEmail(getDb(), email);
    }
  });

  it("keeps every event when the removal fails partway", async () => {
    if (!(await isDatabaseAvailable())) {
      console.warn("Skipping: database not available");
      return;
    }

    const { email, userId } = await registerTestUser();

    try {
      const item = await createLoggedItem(userId, [
        "2026-05-01T08:00:00.000Z",
        "2026-05-01T10:00:00.000Z",
        ...laterDays(2),
      ]);
      const eventsBefore = await getEventsForItem(getDb(), userId, item.id);
      const itemBefore = await getItemForUser(getDb(), userId, item.id);

      await expect(
        deleteItemEventsOnDayForUser(databaseFailingOnUpdate(), userId, item.id, onOldestDay),
      ).rejects.toThrow("Update failed");

      expect(await getEventsForItem(getDb(), userId, item.id)).toEqual(eventsBefore);
      expect(await getItemForUser(getDb(), userId, item.id)).toEqual(itemBefore);
    } finally {
      await deleteItemsForUser(getDb(), userId);
      await deleteUserByEmail(getDb(), email);
    }
  });

  it("rejects impossible dates and items the user cannot open", async () => {
    if (!(await isDatabaseAvailable())) {
      console.warn("Skipping: database not available");
      return;
    }

    const owner = await registerTestUser();
    const stranger = await registerTestUser();

    try {
      const item = await createLoggedItem(owner.userId, [`${OLDEST_DAY}T10:00:00.000Z`]);

      expect((await removeDay(item.id, "2026-02-30", owner.sessionId)).status).toBe(400);
      expect((await removeDay(item.id, OLDEST_DAY, stranger.sessionId)).status).toBe(404);
      expect(await getEventsForItem(getDb(), owner.userId, item.id)).toHaveLength(1);
    } finally {
      await deleteItemsForUser(getDb(), owner.userId);
      await deleteUserByEmail(getDb(), owner.email);
      await deleteUserByEmail(getDb(), stranger.email);
    }
  });
});
