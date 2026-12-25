import { describe, expect, it } from "bun:test";
import { getAttentionSectionDefaults, retainLifeAreaFilter } from "../../src/utils/homeGroups";

describe("getAttentionSectionDefaults", () => {
  it("opens needs attention when that group has items", () => {
    expect(getAttentionSectionDefaults(2, 3)).toEqual({
      needsAttention: true,
      gettingStale: false,
      lookingGood: false,
    });
  });

  it("opens getting stale when needs attention is empty", () => {
    expect(getAttentionSectionDefaults(0, 4)).toEqual({
      needsAttention: false,
      gettingStale: true,
      lookingGood: false,
    });
  });

  it("opens looking good when nothing else is asking for attention", () => {
    expect(getAttentionSectionDefaults(0, 0)).toEqual({
      needsAttention: false,
      gettingStale: false,
      lookingGood: true,
    });
  });
});

describe("retainLifeAreaFilter", () => {
  it("returns to All when the filtered area loses its last item to another area", () => {
    const refreshed = [{ lifeArea: "health" as const }, { lifeArea: "home" as const }];

    expect(retainLifeAreaFilter("self_care", refreshed)).toBeNull();
  });

  it("returns to All when the last item in the filtered area is deleted", () => {
    expect(retainLifeAreaFilter("self_care", [{ lifeArea: "home" }])).toBeNull();
    expect(retainLifeAreaFilter("self_care", [])).toBeNull();
  });

  it("keeps a filter that still has items", () => {
    const refreshed = [{ lifeArea: "self_care" as const }, { lifeArea: "home" as const }];

    expect(retainLifeAreaFilter("self_care", refreshed)).toBe("self_care");
  });

  it("stays on All when no filter is selected", () => {
    expect(retainLifeAreaFilter(null, [{ lifeArea: "home" }])).toBeNull();
  });
});
