"use client";

import { TIMEZONE_AUTOSYNC_KEY } from "@/lib/users/browser-timezone";
import { adoptDefaultTimeZone } from "@/lib/users/default-timezone";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function TimezoneSync() {
  const router = useRouter();

  useEffect(() => {
    if (window.localStorage.getItem(TIMEZONE_AUTOSYNC_KEY)) {
      return;
    }

    let cancelled = false;

    async function syncTimezone() {
      try {
        const { changed } = await adoptDefaultTimeZone();
        if (changed) {
          // Pages rendered before the sync still hold the old zone.
          router.refresh();
        }

        if (!cancelled) {
          window.localStorage.setItem(TIMEZONE_AUTOSYNC_KEY, "1");
          window.dispatchEvent(new Event("tend:timezone-synced"));
        }
      } catch {
        // Retry on the next visit if settings are unreachable.
      }
    }

    void syncTimezone();

    return () => {
      cancelled = true;
    };
  }, [router]);

  return null;
}
