import type { ItemResponse } from "@/lib/items/serialize";
import { REMINDER_POLL_MS } from "@/lib/reminders/polling";
import type { ReminderResponse, RemindersApiResponse } from "@/lib/reminders/serialize";
import { pickHighlight } from "@/lib/reminders/surface-reminders";
import { HOME_DAY_CHECK_MS, createHomeSchedule, createHomeSync } from "@tend/domain";
import { useEffect, useState } from "react";

async function getJson<Body>(url: string): Promise<Body> {
  const response = await fetch(url, { cache: "no-store" });

  if (!response.ok) {
    throw new Error(`${url} responded ${response.status}`);
  }

  return (await response.json()) as Body;
}

export function useHomeSync(initialItems: ItemResponse[], timeZone: string) {
  const [items, setItems] = useState(initialItems);
  const [highlight, setHighlight] = useState<ReminderResponse | null>(null);
  const [sync] = useState(() =>
    createHomeSync({
      load: () =>
        Promise.all([
          getJson<{ items: ItemResponse[] }>("/api/v1/items").catch(() => null),
          getJson<RemindersApiResponse>("/api/v1/reminders").catch(() => null),
        ]),
      apply: ([itemsBody, remindersBody]) => {
        if (itemsBody) {
          setItems(itemsBody.items);
        }
        if (remindersBody) {
          setHighlight(pickHighlight(remindersBody.surfaceNow));
        }
      },
    }),
  );

  // New server props may predate a tend or undo, so they prompt a reload instead of replacing items.
  // biome-ignore lint/correctness/useExhaustiveDependencies: initialItems is the trigger.
  useEffect(() => {
    void sync.revalidate();
  }, [sync, initialItems]);

  useEffect(() => {
    const isDue = createHomeSchedule(REMINDER_POLL_MS);
    const interval = window.setInterval(() => {
      if (isDue(timeZone)) {
        void sync.revalidate();
      }
    }, HOME_DAY_CHECK_MS);

    function handleResume() {
      if (document.visibilityState === "visible") {
        void sync.revalidate();
      }
    }

    document.addEventListener("visibilitychange", handleResume);
    window.addEventListener("focus", handleResume);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleResume);
      window.removeEventListener("focus", handleResume);
    };
  }, [sync, timeZone]);

  function replaceItem(next: ItemResponse) {
    setItems((current) => current.map((item) => (item.id === next.id ? next : item)));
  }

  return { items, highlight, replaceItem, mutate: sync.mutate };
}
