import { LANDING_PROMO_AUTO_ADVANCE_MS } from "@/lib/carousel/auto-advance";

/** Shared PromoCarousel behavior for the onboarding welcome screen. */
export const SHARED_PROMO_CAROUSEL_OPTS = {
  showArrowsOnHover: true,
  autoAdvanceIntervalMs: LANDING_PROMO_AUTO_ADVANCE_MS,
} as const;
