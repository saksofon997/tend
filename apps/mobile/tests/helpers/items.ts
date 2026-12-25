import type { ItemResponse } from "../../src/types";

export function itemFixture(overrides: Partial<ItemResponse> = {}): ItemResponse {
  return {
    id: "item",
    name: "Item",
    type: "want",
    rhythmDays: 7,
    lifeArea: null,
    sharedWith: null,
    canDelete: true,
    lastTendedAt: null,
    status: "needs_attention",
    daysSinceLastTended: null,
    archivedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}
