import { describe, expect, it } from "bun:test";
import { getAttentionSectionDefaults, getLeadingSection } from "../../src/utils/homeGroups";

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

describe("getLeadingSection", () => {
  it("follows attention order", () => {
    expect(getLeadingSection({ needsAttention: [1], gettingStale: [1], lookingGood: [1] })).toBe(
      "needsAttention",
    );
    expect(getLeadingSection({ needsAttention: [], gettingStale: [1], lookingGood: [1] })).toBe(
      "gettingStale",
    );
    expect(getLeadingSection({ needsAttention: [], gettingStale: [], lookingGood: [1] })).toBe(
      "lookingGood",
    );
  });

  it("has no lead when every group is empty", () => {
    expect(getLeadingSection({ needsAttention: [], gettingStale: [], lookingGood: [] })).toBeNull();
  });
});
