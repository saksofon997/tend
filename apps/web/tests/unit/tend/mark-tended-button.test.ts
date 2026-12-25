import { describe, expect, it } from "bun:test";
import {
  MARK_TENDED_CONFIRMATION_MS,
  MarkTendedButton,
  markTendedButtonAccessibleLabel,
  markTendedButtonLabel,
} from "@/components/tend/mark-tended-button";
import { TendItemCard } from "@/components/tend/tend-item-card";
import { I18nProvider } from "@/lib/i18n/client";
import { type Locale, dictionaries } from "@/lib/i18n/dictionaries";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

function formatMessage(
  locale: Locale,
  key: keyof typeof dictionaries.en,
  params: Record<string, string> = {},
) {
  let value: string = dictionaries[locale][key];
  for (const [paramKey, paramValue] of Object.entries(params)) {
    value = value.replace(`{{${paramKey}}}`, paramValue);
  }
  return value;
}

describe("markTendedButtonLabel", () => {
  it("uses the default action label before tending", () => {
    expect(markTendedButtonLabel({ loading: false, confirmed: false })).toBe("Mark tended");
  });

  it("uses the loading label while tending", () => {
    expect(markTendedButtonLabel({ loading: true, confirmed: false })).toBe("Updating…");
  });

  it("uses a short confirmation label after tending", () => {
    expect(markTendedButtonLabel({ loading: false, confirmed: true })).toBe("Tended");
    expect(MARK_TENDED_CONFIRMATION_MS).toBeLessThan(1000);
  });

  it("uses translated labels when provided", () => {
    expect(
      markTendedButtonLabel({
        loading: false,
        confirmed: false,
        idleLabel: "Tendovano",
        loadingLabel: "Čuvanje…",
        confirmedLabel: "Tendovano",
      }),
    ).toBe("Tendovano");
  });
});

describe("markTendedButtonAccessibleLabel", () => {
  it("includes the item name across idle, busy, and confirmed states in both locales", () => {
    for (const locale of ["en", "sr"] as const) {
      const itemName = locale === "en" ? "Water plants" : "Zalivanje biljaka";

      const idle = markTendedButtonAccessibleLabel({
        itemName,
        loading: false,
        confirmed: false,
        idleLabelForItem: formatMessage(locale, "items.markTendedFor", { name: itemName }),
        loadingLabelForItem: formatMessage(locale, "items.markTendedUpdatingFor", {
          name: itemName,
        }),
        confirmedLabelForItem: formatMessage(locale, "items.markTendedConfirmedFor", {
          name: itemName,
        }),
      });
      const busy = markTendedButtonAccessibleLabel({
        itemName,
        loading: true,
        confirmed: false,
        idleLabelForItem: formatMessage(locale, "items.markTendedFor", { name: itemName }),
        loadingLabelForItem: formatMessage(locale, "items.markTendedUpdatingFor", {
          name: itemName,
        }),
        confirmedLabelForItem: formatMessage(locale, "items.markTendedConfirmedFor", {
          name: itemName,
        }),
      });
      const confirmed = markTendedButtonAccessibleLabel({
        itemName,
        loading: false,
        confirmed: true,
        idleLabelForItem: formatMessage(locale, "items.markTendedFor", { name: itemName }),
        loadingLabelForItem: formatMessage(locale, "items.markTendedUpdatingFor", {
          name: itemName,
        }),
        confirmedLabelForItem: formatMessage(locale, "items.markTendedConfirmedFor", {
          name: itemName,
        }),
      });

      expect(idle).toContain(dictionaries[locale]["items.markTended"]);
      expect(idle).toContain(itemName);
      expect(busy).toContain(dictionaries[locale]["items.markTendedUpdating"]);
      expect(busy).toContain(itemName);
      expect(confirmed).toContain(dictionaries[locale]["items.markTendedConfirmed"]);
      expect(confirmed).toContain(itemName);
    }
  });

  it("omits aria-label when no item name is provided", () => {
    expect(
      markTendedButtonAccessibleLabel({
        itemName: "   ",
        loading: false,
        confirmed: false,
        idleLabelForItem: "Mark tended: ",
        loadingLabelForItem: "Updating…: ",
        confirmedLabelForItem: "Tended: ",
      }),
    ).toBeUndefined();
  });
});

describe("TendItemCard MarkTendedButton accessible name", () => {
  it("gives each card button a distinct accessible name while keeping visible text", () => {
    const html = renderToStaticMarkup(
      createElement(
        I18nProvider,
        null,
        createElement(TendItemCard, {
          id: "item-1",
          name: "Water plants",
          type: "want",
          status: "getting_stale",
          daysSinceLastTended: 5,
          rhythmDays: 7,
          onTend: async () => true,
        }),
        createElement(TendItemCard, {
          id: "item-2",
          name: "Stretch",
          type: "must",
          status: "needs_attention",
          daysSinceLastTended: 2,
          rhythmDays: 1,
          onTend: async () => true,
        }),
      ),
    );

    expect(html).toContain('aria-label="Mark tended: Water plants"');
    expect(html).toContain('aria-label="Mark tended: Stretch"');
    expect(html).toContain(">Mark tended</button>");
  });

  it("retains aria-live feedback and item-specific accessible name on MarkTendedButton", () => {
    const html = renderToStaticMarkup(
      createElement(
        I18nProvider,
        null,
        createElement(MarkTendedButton, {
          itemId: "item-1",
          itemName: "Water plants",
          onTend: async () => true,
        }),
      ),
    );

    expect(html).toContain('aria-label="Mark tended: Water plants"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain(">Mark tended</button>");
  });
});
