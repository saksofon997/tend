import { describe, expect, it } from "bun:test";
import { DELETE as deleteEvent, PATCH as patchEvent } from "@/app/api/v1/activity/[eventId]/route";
import { POST as register } from "@/app/api/v1/auth/register/route";
import { GET as getItem, PATCH as patchItem } from "@/app/api/v1/items/[id]/route";
import { POST as tendItem } from "@/app/api/v1/items/[id]/tend/route";
import { POST as createItem } from "@/app/api/v1/items/route";
import { SESSION_COOKIE_NAME } from "@/lib/auth/constants";
import { validateSessionFromId } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import {
  deleteItemsForUser,
  deleteUserByEmail,
  isDatabaseAvailable,
  tendEvents,
  updateUserTimezone,
} from "@tend/db";
import { shiftCalendarDate } from "@tend/domain";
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
});
