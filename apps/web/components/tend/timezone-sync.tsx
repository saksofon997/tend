"use client";

import { TIMEZONE_AUTOSYNC_KEY, browserTimeZone } from "@/lib/users/browser-timezone";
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
        const response = await fetch("/api/v1/settings");
        if (!response.ok) {
          return;
        }

        const body = (await response.json()) as { settings?: { timezone?: string } };
        const saved = body.settings?.timezone ?? "UTC";
        const browser = browserTimeZone();

        if (saved === "UTC" && browser !== "UTC") {
          const update = await fetch("/api/v1/settings", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ timezone: browser }),
          });
          if (!update.ok) {
            return;
          }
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
