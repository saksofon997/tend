import { describe, expect, it } from "bun:test";
import { PROMO_AUTO_ADVANCE_MS } from "@/lib/carousel/auto-advance";
import { SHARED_PROMO_CAROUSEL_OPTS } from "@/lib/carousel/promo-carousel-config";

describe("SHARED_PROMO_CAROUSEL_OPTS", () => {
  it("auto-advances on the promo interval", () => {
    expect(SHARED_PROMO_CAROUSEL_OPTS.autoAdvanceIntervalMs).toBe(PROMO_AUTO_ADVANCE_MS);
  });

  it("reveals arrows on hover instead of showing them by default", () => {
    expect(SHARED_PROMO_CAROUSEL_OPTS.showArrowsOnHover).toBe(true);
  });
});
