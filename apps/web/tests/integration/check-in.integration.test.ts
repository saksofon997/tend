import { describe, expect, it } from "bun:test";
import { POST as register } from "@/app/api/v1/auth/register/route";
import { GET as getCheckIn } from "@/app/api/v1/check-in/route";
import { POST as tendItem } from "@/app/api/v1/items/[id]/tend/route";
import { POST as createItem } from "@/app/api/v1/items/route";
import { SESSION_COOKIE_NAME } from "@/lib/auth/constants";
import { validateSessionFromId } from "@/lib/auth/session";
import { loadCheckInSummary } from "@/lib/check-in/load";
import { getDb } from "@/lib/db";
import {
  createUserRecord,
  deleteItemsForUser,
  deleteUserByEmail,
  isDatabaseAvailable,
  tendEvents,
  tendItems,
  updateUserTimezone,
} from "@tend/db";
import { type CheckInSummary, MS_PER_DAY, buildCheckInSummary } from "@tend/domain";
import { unsetEnv } from "../env";

function uniqueEmail(): string {
  return `check-in-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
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
        displayName: "Check In Tester",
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

describe("check-in integration", () => {
  it("summarizes recent tending for the selected period", async () => {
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
            name: "Journal",
            type: "want",
            rhythmDays: 7,
            lifeArea: "self_care",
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

      const weekResponse = await getCheckIn(
        authedRequest("http://localhost/api/v1/check-in?period=week", sessionId),
      );
      expect(weekResponse.status).toBe(200);
      const weekBody = (await weekResponse.json()) as {
        period: string;
        summary: CheckInSummary;
      };

      expect(weekBody.period).toBe("week");
      expect(weekBody.summary.totalTends).toBeGreaterThanOrEqual(1);
      expect(weekBody.summary.careDays).toBeGreaterThanOrEqual(1);
      expect(weekBody.summary.mostTendedItem?.name).toBe("Journal");

      const invalidResponse = await getCheckIn(
        authedRequest("http://localhost/api/v1/check-in?period=year", sessionId),
      );
      expect(invalidResponse.status).toBe(400);
    } finally {
      await deleteItemsForUser(getDb(), userId);
      await deleteUserByEmail(getDb(), email);
    }
  });

  it("does not drop the oldest day from a history longer than 500 tends", async () => {
    if (!(await isDatabaseAvailable())) {
      console.warn("Skipping: database not available");
      return;
    }

    const database = getDb();
    const email = uniqueEmail();
    const user = await createUserRecord(database, {
      displayName: "Long History",
      email,
      passwordHash: "unused",
    });

    try {
      await updateUserTimezone(database, user.id, "Europe/Belgrade");
      const inserted = await database
        .insert(tendItems)
        .values([
          { userId: user.id, name: "Plants", type: "want", rhythmDays: 7, lifeArea: "household" },
          { userId: user.id, name: "Walk", type: "want", rhythmDays: 7, lifeArea: "health" },
        ])
        .returning();
      const plants = inserted.find((item) => item.name === "Plants");
      const walk = inserted.find((item) => item.name === "Walk");
      if (!plants || !walk) {
        throw new Error("Expected both items");
      }

      // The 500 newest tends split evenly, so only the oldest one decides the top item and area.
      const now = new Date("2026-07-15T12:00:00.000Z");
      const recentEvents = Array.from({ length: 500 }, (_, index) => ({
        itemId: index % 2 === 0 ? walk.id : plants.id,
        tendedAt: new Date(Date.UTC(2026, 6, 14, 8) - (index % 5) * 7 * MS_PER_DAY - index * 1000),
      }));
      // 23:30 UTC on Saturday is already Sunday in Belgrade.
      const oldestEvent = { itemId: plants.id, tendedAt: new Date("2025-01-04T23:30:00.000Z") };
      const fixture = [...recentEvents, oldestEvent];
      await database.insert(tendEvents).values(fixture);

      const names = new Map(inserted.map((item) => [item.id, item.name]));
      const expectedHistory = (zone: string) => {
        const { attentionCounts: _, ...history } = buildCheckInSummary(
          inserted,
          fixture.map((event, index) => ({
            id: String(index),
            itemId: event.itemId,
            itemName: names.get(event.itemId) ?? "",
            tendedAt: event.tendedAt,
          })),
          zone,
        );
        return history;
      };

      const all = await loadCheckInSummary(database, user.id, "all", now);
      expect(all).toMatchObject(expectedHistory("Europe/Belgrade"));
      expect(all.totalTends).toBe(501);
      expect(all.careDays).toBe(6);
      expect(all.weekdayCounts[0]).toEqual({ weekday: 0, count: 1 });
      expect(all.weekdayCounts[2]).toEqual({ weekday: 2, count: 500 });
      expect(all.mostTendedItem).toEqual({ itemId: plants.id, name: "Plants", count: 251 });
      expect(all.mostTendedLifeArea).toEqual({ lifeArea: "household", count: 251 });

      const week = await loadCheckInSummary(database, user.id, "week", now);
      expect(week.totalTends).toBe(100);
      expect(week.careDays).toBe(1);
      expect(week.mostTendedItem).toEqual({ itemId: walk.id, name: "Walk", count: 50 });

      // Zones the app accepts but Postgres rejects or reads with the opposite sign.
      for (const [zone, oldestWeekday] of [
        ["+05:30", 0],
        ["+0530", 0],
        ["-0800", 6],
      ] as const) {
        await updateUserTimezone(database, user.id, zone);
        const summary = await loadCheckInSummary(database, user.id, "all", now);
        expect(summary).toMatchObject(expectedHistory(zone));
        expect(summary.weekdayCounts[oldestWeekday]).toEqual({ weekday: oldestWeekday, count: 1 });
      }
    } finally {
      await deleteItemsForUser(database, user.id);
      await deleteUserByEmail(database, email);
    }
  });

  it("rejects unauthenticated check-in requests", async () => {
    const response = await getCheckIn(new Request("http://localhost/api/v1/check-in"));
    expect(response.status).toBe(401);
  });
});
