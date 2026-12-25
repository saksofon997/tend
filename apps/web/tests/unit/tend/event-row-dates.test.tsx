import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { ActivityListItem } from "@/components/tend/activity-list-item";
import { TendEventRow } from "@/components/tend/tend-event-row";
import { I18nProvider } from "@/lib/i18n/client";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const tendedAt = "2026-01-10T23:30:00.000Z";
const noop = async () => {};
const hostTimeZone = process.env.TZ;

beforeAll(() => {
  process.env.TZ = "UTC";
});

afterAll(() => {
  process.env.TZ = hostTimeZone ?? "Etc/UTC";
});

function render(row: ReactNode) {
  return renderToStaticMarkup(<I18nProvider>{row}</I18nProvider>);
}

describe("event rows with a Belgrade account on a UTC device", () => {
  it("shows Sunday in the History row for a Saturday 23:30 UTC event", () => {
    const html = render(
      <ActivityListItem
        entry={{
          id: "event-1",
          itemId: "item-1",
          itemName: "Water plants",
          itemType: "want",
          tendedAt,
          createdAt: tendedAt,
        }}
        timeZone="Europe/Belgrade"
        onUpdate={noop}
        onDelete={noop}
      />,
    );

    expect(html).toContain("Jan 11, 2026");
  });

  it("shows Sunday in the item detail row for a Saturday 23:30 UTC event", () => {
    const html = render(
      <TendEventRow
        event={{ id: "event-1", itemId: "item-1", tendedAt, createdAt: tendedAt }}
        timeZone="Europe/Belgrade"
        onUpdate={noop}
        onDelete={noop}
      />,
    );

    expect(html).toContain("Jan 11, 2026");
  });
});
