import { describe, expect, it } from "bun:test";
import { POST as register } from "@/app/api/v1/auth/register/route";
import {
  DELETE as deleteItem,
  GET as getItem,
  PATCH as updateItem,
} from "@/app/api/v1/items/[id]/route";
import { POST as tendItem } from "@/app/api/v1/items/[id]/tend/route";
import { POST as createItem, GET as getItems } from "@/app/api/v1/items/route";
import { SESSION_COOKIE_NAME } from "@/lib/auth/constants";
import { validateSessionFromId } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { deleteItemsForUser, deleteUserByEmail, isDatabaseAvailable } from "@tend/db";
import { unsetEnv } from "../env";

function uniqueEmail(): string {
  return `items-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`;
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
        displayName: "Items Tester",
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

describe("items integration", () => {
  it("creates, lists, tends, archives, and deletes an item", async () => {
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
          }),
        }),
      );

      expect(createResponse.status).toBe(201);
      const created = (await createResponse.json()) as {
        item: { id: string; status: string; name: string; canDelete: boolean };
      };
      expect(created.item.name).toBe("Bed sheets");
      expect(created.item.status).toBe("fresh");
      expect(created.item.canDelete).toBe(true);

      const listResponse = await getItems(
        authedRequest("http://localhost/api/v1/items", sessionId),
      );
      expect(listResponse.status).toBe(200);
      const listed = (await listResponse.json()) as {
        items: Array<{ id: string; canDelete: boolean }>;
      };
      expect(listed.items.find((item) => item.id === created.item.id)?.canDelete).toBe(true);

      const tendResponse = await tendItem(
        authedRequest(`http://localhost/api/v1/items/${created.item.id}/tend`, sessionId, {
          method: "POST",
          body: JSON.stringify({}),
        }),
        { params: Promise.resolve({ id: created.item.id }) },
      );
      expect(tendResponse.status).toBe(200);
      const tended = (await tendResponse.json()) as { item: { status: string } };
      expect(tended.item.status).toBe("fresh");

      const deleteWithoutConfirm = await deleteItem(
        authedRequest(`http://localhost/api/v1/items/${created.item.id}`, sessionId, {
          method: "DELETE",
        }),
        { params: Promise.resolve({ id: created.item.id }) },
      );
      expect(deleteWithoutConfirm.status).toBe(400);

      const deleteResponse = await deleteItem(
        authedRequest(`http://localhost/api/v1/items/${created.item.id}?confirm=true`, sessionId, {
          method: "DELETE",
        }),
        { params: Promise.resolve({ id: created.item.id }) },
      );
      expect(deleteResponse.status).toBe(200);
    } finally {
      await deleteItemsForUser(getDb(), userId);
      await deleteUserByEmail(getDb(), email);
    }
  });

  it("shares an item with a friend and lets either user tend it", async () => {
    if (!(await isDatabaseAvailable())) {
      console.warn("Skipping: database not available");
      return;
    }

    const owner = await registerTestUser();
    const friend = await registerTestUser();

    try {
      const createResponse = await createItem(
        authedRequest("http://localhost/api/v1/items", owner.sessionId, {
          method: "POST",
          body: JSON.stringify({
            name: "Dinner together",
            type: "want",
            rhythmDays: 14,
            lifeArea: "relationships",
            lastTendedAt: "2026-06-01T10:00:00.000Z",
            sharedWithEmail: friend.email,
          }),
        }),
      );

      expect(createResponse.status).toBe(201);
      const created = (await createResponse.json()) as {
        item: {
          id: string;
          canDelete: boolean;
          sharedWith: { email: string; displayName: string } | null;
        };
      };
      expect(created.item.sharedWith?.email).toBe(friend.email);
      expect(created.item.canDelete).toBe(true);

      const friendListResponse = await getItems(
        authedRequest("http://localhost/api/v1/items", friend.sessionId),
      );
      expect(friendListResponse.status).toBe(200);
      const friendList = (await friendListResponse.json()) as {
        items: Array<{ id: string; canDelete: boolean; sharedWith: { email: string } | null }>;
      };
      const sharedForFriend = friendList.items.find((item) => item.id === created.item.id);
      expect(sharedForFriend?.sharedWith?.email).toBe(owner.email);
      expect(sharedForFriend?.canDelete).toBe(false);

      const friendDeleteResponse = await deleteItem(
        authedRequest(
          `http://localhost/api/v1/items/${created.item.id}?confirm=true`,
          friend.sessionId,
          {
            method: "DELETE",
          },
        ),
        { params: Promise.resolve({ id: created.item.id }) },
      );
      expect(friendDeleteResponse.status).toBe(404);

      const tendedAt = "2026-06-18T10:00:00.000Z";
      const friendTendResponse = await tendItem(
        authedRequest(`http://localhost/api/v1/items/${created.item.id}/tend`, friend.sessionId, {
          method: "POST",
          body: JSON.stringify({ tendedAt }),
        }),
        { params: Promise.resolve({ id: created.item.id }) },
      );
      expect(friendTendResponse.status).toBe(200);

      const ownerListResponse = await getItems(
        authedRequest("http://localhost/api/v1/items", owner.sessionId),
      );
      const ownerList = (await ownerListResponse.json()) as {
        items: Array<{ id: string; lastTendedAt: string | null }>;
      };
      expect(ownerList.items.find((item) => item.id === created.item.id)?.lastTendedAt).toBe(
        tendedAt,
      );
    } finally {
      await deleteItemsForUser(getDb(), owner.userId);
      await deleteItemsForUser(getDb(), friend.userId);
      await deleteUserByEmail(getDb(), owner.email);
      await deleteUserByEmail(getDb(), friend.email);
    }
  });

  describe("editing a shared item", () => {
    type SharedItem = {
      id: string;
      rhythmDays: number;
      canDelete: boolean;
      sharedWith: { email: string } | null;
    };
    type TestUser = Awaited<ReturnType<typeof registerTestUser>>;

    async function withSharedItem(
      run: (context: { owner: TestUser; friend: TestUser; itemId: string }) => Promise<void>,
    ) {
      if (!(await isDatabaseAvailable())) {
        console.warn("Skipping: database not available");
        return;
      }

      const owner = await registerTestUser();
      const friend = await registerTestUser();

      try {
        const response = await createItem(
          authedRequest("http://localhost/api/v1/items", owner.sessionId, {
            method: "POST",
            body: JSON.stringify({
              name: "Dinner together",
              type: "want",
              rhythmDays: 14,
              sharedWithEmail: friend.email,
            }),
          }),
        );
        expect(response.status).toBe(201);
        const { item } = (await response.json()) as { item: SharedItem };
        await run({ owner, friend, itemId: item.id });
      } finally {
        await deleteItemsForUser(getDb(), owner.userId);
        await deleteItemsForUser(getDb(), friend.userId);
        await deleteUserByEmail(getDb(), owner.email);
        await deleteUserByEmail(getDb(), friend.email);
      }
    }

    function patchItem(user: TestUser, itemId: string, body: Record<string, unknown>) {
      return updateItem(
        authedRequest(`http://localhost/api/v1/items/${itemId}`, user.sessionId, {
          method: "PATCH",
          body: JSON.stringify(body),
        }),
        { params: Promise.resolve({ id: itemId }) },
      );
    }

    function openItem(user: TestUser, itemId: string) {
      return getItem(authedRequest(`http://localhost/api/v1/items/${itemId}`, user.sessionId), {
        params: Promise.resolve({ id: itemId }),
      });
    }

    async function expectBothCanReopen(
      { owner, friend, itemId }: { owner: TestUser; friend: TestUser; itemId: string },
      rhythmDays: number,
    ) {
      const ownerResponse = await openItem(owner, itemId);
      expect(ownerResponse.status).toBe(200);
      const ownerView = (await ownerResponse.json()) as { item: SharedItem };
      expect(ownerView.item).toMatchObject({
        rhythmDays,
        canDelete: true,
        sharedWith: { email: friend.email },
      });

      const friendResponse = await openItem(friend, itemId);
      expect(friendResponse.status).toBe(200);
      const friendView = (await friendResponse.json()) as { item: SharedItem };
      expect(friendView.item).toMatchObject({
        rhythmDays,
        canDelete: false,
        sharedWith: { email: owner.email },
      });
    }

    it("keeps both participants when the friend edits only the rhythm", async () => {
      await withSharedItem(async (context) => {
        const response = await patchItem(context.friend, context.itemId, { rhythmDays: 21 });

        expect(response.status).toBe(200);
        await expectBothCanReopen(context, 21);
      });
    });

    it("keeps both participants when the friend's edit resends the owner's email", async () => {
      await withSharedItem(async (context) => {
        const response = await patchItem(context.friend, context.itemId, {
          rhythmDays: 21,
          sharedWithEmail: context.owner.email.toUpperCase(),
        });

        expect(response.status).toBe(200);
        const { item } = (await response.json()) as { item: SharedItem };
        expect(item.sharedWith?.email).toBe(context.owner.email);
        await expectBothCanReopen(context, 21);
      });
    });

    it("keeps both participants when the owner's edit resends the friend's email", async () => {
      await withSharedItem(async (context) => {
        const response = await patchItem(context.owner, context.itemId, {
          rhythmDays: 21,
          sharedWithEmail: context.friend.email,
        });

        expect(response.status).toBe(200);
        await expectBothCanReopen(context, 21);
      });
    });

    it("still removes sharing when the owner clears the friend's email", async () => {
      await withSharedItem(async ({ owner, friend, itemId }) => {
        const response = await patchItem(owner, itemId, { sharedWithEmail: null });

        expect(response.status).toBe(200);
        expect((await openItem(owner, itemId)).status).toBe(200);
        expect((await openItem(friend, itemId)).status).toBe(404);
      });
    });
  });

  it("keeps last tended time when a backdated tend is logged", async () => {
    if (!(await isDatabaseAvailable())) {
      console.warn("Skipping: database not available");
      return;
    }

    const { email, userId, sessionId } = await registerTestUser();

    try {
      const tendedNow = new Date();
      const createResponse = await createItem(
        authedRequest("http://localhost/api/v1/items", sessionId, {
          method: "POST",
          body: JSON.stringify({
            name: "Water plants",
            type: "want",
            rhythmDays: 7,
            lastTendedAt: tendedNow.toISOString(),
          }),
        }),
      );
      expect(createResponse.status).toBe(201);
      const created = (await createResponse.json()) as {
        item: { id: string; lastTendedAt: string; status: string };
      };

      const backdated = new Date(tendedNow.getTime() - 9 * 24 * 60 * 60 * 1000).toISOString();
      const tendResponse = await tendItem(
        authedRequest(`http://localhost/api/v1/items/${created.item.id}/tend`, sessionId, {
          method: "POST",
          body: JSON.stringify({ tendedAt: backdated }),
        }),
        { params: Promise.resolve({ id: created.item.id }) },
      );
      expect(tendResponse.status).toBe(200);
      const tended = (await tendResponse.json()) as {
        item: { lastTendedAt: string; status: string };
        event: { tendedAt: string };
      };
      expect(tended.event.tendedAt).toBe(backdated);
      expect(tended.item.lastTendedAt).toBe(created.item.lastTendedAt);
      expect(tended.item.status).toBe("fresh");

      const detailResponse = await getItem(
        authedRequest(`http://localhost/api/v1/items/${created.item.id}`, sessionId),
        { params: Promise.resolve({ id: created.item.id }) },
      );
      expect(detailResponse.status).toBe(200);
      const detail = (await detailResponse.json()) as {
        item: { lastTendedAt: string; status: string };
        recentEvents: Array<{ tendedAt: string }>;
      };
      expect(detail.item.lastTendedAt).toBe(created.item.lastTendedAt);
      expect(detail.item.status).toBe("fresh");
      expect(detail.recentEvents.some((event) => event.tendedAt === backdated)).toBe(true);
    } finally {
      await deleteItemsForUser(getDb(), userId);
      await deleteUserByEmail(getDb(), email);
    }
  });
});
