import { ItemDetailView } from "@/components/tend/item-detail-view";
import { validateSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { serializeItem, serializeTendEvent } from "@/lib/items/serialize";
import { getSharedUserMapForItems, sharedUserForItem } from "@/lib/items/sharing";
import { timezoneForUser } from "@/lib/users/timezone";
import {
  ITEM_EVENT_LIST_LIMIT,
  getEventsForItem,
  getItemForUser,
  getUserSettings,
  isOnboardingComplete,
} from "@tend/db";
import { buildItemRegularity } from "@tend/domain";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: ItemDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  return {
    title: "Item · Tend",
  };
}

interface ItemDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ItemDetailPage({ params }: ItemDetailPageProps) {
  const { user } = await validateSession();

  if (!user) {
    redirect("/login");
  }

  const database = getDb();
  const settings = await getUserSettings(database, user.id);
  if (!isOnboardingComplete(settings)) {
    redirect("/onboarding");
  }

  const { id } = await params;
  const now = new Date();
  const item = await getItemForUser(database, user.id, id);

  if (!item) {
    notFound();
  }

  const [events, sharedUserMap, timeZone] = await Promise.all([
    getEventsForItem(database, user.id, id),
    getSharedUserMapForItems(database, user.id, [item]),
    timezoneForUser(database, user.id),
  ]);

  return (
    <ItemDetailView
      user={{ displayName: user.displayName }}
      initialItem={serializeItem(
        item,
        now,
        sharedUserForItem(item, user.id, sharedUserMap),
        user.id,
        timeZone,
      )}
      initialEvents={events.slice(0, ITEM_EVENT_LIST_LIMIT).map(serializeTendEvent)}
      initialRegularity={buildItemRegularity(events, now, timeZone)}
      timeZone={timeZone}
    />
  );
}
