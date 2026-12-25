"use client";

import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { AttentionSection } from "@/components/tend/attention-section";
import { EmptyState, EmptyStatePreset } from "@/components/tend/empty-state";
import { LifeAreaFilter } from "@/components/tend/life-area-filter";
import { SwipeHint } from "@/components/tend/swipe-hint";
import { TendItemCard } from "@/components/tend/tend-item-card";
import { UndoToast } from "@/components/tend/undo-toast";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  type AttentionListItem,
  buildAttentionGroups,
  getAttentionSectionDefaults,
  shouldShowAllFreshBanner,
} from "@/lib/design/home-groups";
import { useI18n } from "@/lib/i18n/client";
import type { ItemResponse, TendEventResponse } from "@/lib/items/serialize";
import { useHomeSync } from "@/lib/items/use-home-sync";
import { LIFE_AREA_ORDER } from "@/lib/onboarding/constants";
import { pickHighlight } from "@/lib/reminders/surface-reminders";
import { type LifeArea, lifeAreasInUse } from "@tend/domain";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

interface Undoable {
  eventId: string;
  name: string;
}

interface HomeViewProps {
  user: { displayName: string };
  initialItems: ItemResponse[];
  timeZone: string;
}

export function HomeView({ user, initialItems, timeZone }: HomeViewProps) {
  const router = useRouter();
  const { t } = useI18n();
  const { items, surfaceNow, replaceItem, mutate } = useHomeSync(initialItems, timeZone);
  const [undoable, setUndoable] = useState<Undoable | null>(null);
  const [lifeAreaFilter, setLifeAreaFilter] = useState<LifeArea | null>(null);
  const [tendError, setTendError] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    if (!lifeAreaFilter) {
      return items;
    }

    return items.filter((item) => item.lifeArea === lifeAreaFilter);
  }, [items, lifeAreaFilter]);

  const highlight = useMemo(
    () => pickHighlight(surfaceNow, filteredItems),
    [surfaceNow, filteredItems],
  );
  const groups = useMemo(() => buildAttentionGroups(filteredItems), [filteredItems]);
  const sectionDefaults = useMemo(
    () => getAttentionSectionDefaults(groups.needsAttention.length, groups.gettingStale.length),
    [groups.needsAttention.length, groups.gettingStale.length],
  );

  const lifeAreas = useMemo(() => lifeAreasInUse(items, LIFE_AREA_ORDER), [items]);
  const subtitle = highlight
    ? t("home.startWith", { name: highlight.name })
    : shouldShowAllFreshBanner(groups)
      ? t("home.allFresh.title")
      : undefined;

  async function handleTend(itemId: string): Promise<boolean> {
    setTendError(null);

    return mutate(async () => {
      const response = await fetch(`/api/v1/items/${itemId}/tend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }).catch(() => null);

      if (!response?.ok) {
        setTendError(t("errors.item.mark"));
        return false;
      }

      const body = (await response.json()) as { item: ItemResponse; event: TendEventResponse };
      replaceItem(body.item);
      setUndoable({ eventId: body.event.id, name: body.item.name });
      router.refresh();
      return true;
    });
  }

  async function handleUndo({ eventId }: Undoable) {
    setUndoable(null);

    await mutate(async () => {
      const response = await fetch(`/api/v1/activity/${eventId}`, { method: "DELETE" }).catch(
        () => null,
      );

      if (!response?.ok) {
        setTendError(t("errors.item.undo"));
        return;
      }

      const body = (await response.json()) as { item: ItemResponse };
      replaceItem(body.item);
      router.refresh();
    });
  }

  function renderItemCard(item: AttentionListItem) {
    return (
      <TendItemCard
        key={item.id}
        id={item.id}
        name={item.name}
        type={item.type}
        status={item.status}
        daysSinceLastTended={item.daysSinceLastTended}
        rhythmDays={item.rhythmDays}
        lifeArea={item.lifeArea}
        sharedWith={item.sharedWith}
        onTend={handleTend}
      />
    );
  }

  return (
    <AppShell user={user} activePath="/">
      <PageHeader
        title={t("home.title", { name: user.displayName })}
        subtitle={subtitle}
        action={
          <Button asChild className="hidden md:inline-flex">
            <Link href="/items/new">
              <Plus className="size-4" strokeWidth={1.75} aria-hidden />
              {t("home.addItem")}
            </Link>
          </Button>
        }
      />

      {tendError ? (
        <Alert variant="error" className="mb-6">
          {tendError}
        </Alert>
      ) : null}

      {items.length === 0 ? (
        <EmptyStatePreset
          preset="no-items"
          action={
            <Button asChild>
              <Link href="/items/new">{t("home.addFirstItem")}</Link>
            </Button>
          }
        />
      ) : filteredItems.length === 0 ? (
        <>
          <LifeAreaFilter
            areas={lifeAreas}
            selected={lifeAreaFilter}
            onChange={setLifeAreaFilter}
          />
          <EmptyState
            title={t("home.areaEmpty.title")}
            description={t("home.areaEmpty.body")}
            action={
              <Button type="button" variant="secondary" onClick={() => setLifeAreaFilter(null)}>
                {t("common.showAllItems")}
              </Button>
            }
          />
        </>
      ) : (
        <>
          <LifeAreaFilter
            areas={lifeAreas}
            selected={lifeAreaFilter}
            onChange={setLifeAreaFilter}
          />
          <SwipeHint />

          <AttentionSection
            key={sectionDefaults.needsAttention ? "needs-open" : "needs-closed"}
            title={t("sections.needsAttention")}
            count={groups.needsAttention.length}
            defaultOpen={sectionDefaults.needsAttention}
          >
            {groups.needsAttention.map(renderItemCard)}
          </AttentionSection>

          <AttentionSection
            key={sectionDefaults.gettingStale ? "stale-open" : "stale-closed"}
            title={t("sections.gettingStale")}
            count={groups.gettingStale.length}
            defaultOpen={sectionDefaults.gettingStale}
          >
            {groups.gettingStale.map(renderItemCard)}
          </AttentionSection>

          <AttentionSection
            key={sectionDefaults.lookingGood ? "good-open" : "good-closed"}
            title={t("sections.lookingGood")}
            count={groups.lookingGood.length}
            defaultOpen={sectionDefaults.lookingGood}
          >
            {groups.lookingGood.map(renderItemCard)}
          </AttentionSection>
        </>
      )}
      {undoable ? (
        <UndoToast
          key={undoable.eventId}
          message={t("items.tendedNamed", { name: undoable.name })}
          onUndo={() => void handleUndo(undoable)}
          onDismiss={() => setUndoable(null)}
        />
      ) : null}
    </AppShell>
  );
}
