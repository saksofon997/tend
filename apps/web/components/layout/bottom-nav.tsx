"use client";

import { useI18n } from "@/lib/i18n/client";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";
import { BookOpen, ChartNoAxesColumn, House, type LucideIcon, Plus, Settings } from "lucide-react";
import Link from "next/link";

interface BottomNavItem {
  href: string;
  labelKey: TranslationKey;
  Icon: LucideIcon;
  alsoActiveOn?: string;
}

/** Same five destinations, in the same order, as the app's tab bar. */
export const BOTTOM_NAV_ITEMS: BottomNavItem[] = [
  { href: "/", labelKey: "nav.home", Icon: House },
  { href: "/reflections", labelKey: "nav.reflections", Icon: BookOpen },
  { href: "/items/new", labelKey: "home.addItem", Icon: Plus },
  {
    href: "/check-in",
    labelKey: "nav.checkIn",
    Icon: ChartNoAxesColumn,
    alsoActiveOn: "/history",
  },
  {
    href: "/settings",
    labelKey: "settings.open",
    Icon: Settings,
    alsoActiveOn: "/settings/availability",
  },
];

export function BottomNav({ activePath }: { activePath?: string }) {
  const { t } = useI18n();

  return (
    <nav
      aria-label={t("nav.main")}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--tend-border-subtle)] bg-card px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
    >
      <ul className="flex items-end justify-around gap-1">
        {BOTTOM_NAV_ITEMS.map(({ href, labelKey, Icon, alsoActiveOn }) => {
          const active = activePath === href || (alsoActiveOn && activePath === alsoActiveOn);
          const isAdd = href === "/items/new";

          return (
            <li key={href} className="min-w-0 flex-1">
              <Link
                href={href}
                aria-label={t(labelKey)}
                aria-current={active ? "page" : undefined}
                className="group flex min-h-[3.375rem] flex-col items-center focus-visible:outline-none"
              >
                <span
                  className={cn(
                    "flex items-center justify-center rounded-full border border-transparent transition-colors duration-[var(--tend-duration-fast)] group-focus-visible:ring-2 group-focus-visible:ring-ring",
                    isAdd
                      ? "-mt-5 size-[3.375rem] bg-primary text-primary-foreground shadow-[var(--tend-shadow-md)] group-active:bg-[var(--tend-primary-hover)]"
                      : "size-9 text-muted-foreground",
                    active && !isAdd && "tend-dew-selected",
                  )}
                >
                  <Icon className={isAdd ? "size-6" : "size-5"} strokeWidth={1.75} aria-hidden />
                </span>
                {isAdd ? null : (
                  <span
                    className={cn(
                      "mt-0.5 max-w-full truncate text-[0.6875rem] leading-4",
                      active ? "font-semibold text-primary" : "font-medium text-muted-foreground",
                    )}
                  >
                    {t(labelKey)}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
