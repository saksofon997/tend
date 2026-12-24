"use client";

import { BottomNav } from "@/components/layout/bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { TendLogoLink } from "@/components/layout/tend-logo-link";
import { TendSceneBackground } from "@/components/layout/tend-scene-background";
import { UserMenu } from "@/components/layout/user-menu";
import { TimezoneSync } from "@/components/tend/timezone-sync";
import { useI18n } from "@/lib/i18n/client";
import { useShellHeaderCollapsed } from "@/lib/layout/shell-header-collapse";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useState } from "react";

interface AppShellProps {
  children: React.ReactNode;
  user?: { displayName: string };
  activePath?: string;
  width?: "column" | "wide";
}

export const NAV_ITEMS = [
  { href: "/", labelKey: "nav.home" },
  { href: "/check-in", labelKey: "nav.checkIn" },
  { href: "/reflections", labelKey: "nav.reflections" },
  { href: "/history", labelKey: "nav.activity" },
  { href: "/settings/availability", labelKey: "nav.availability" },
] as const;

export const APP_SHELL_HEADER_ROW_CLASS =
  "tend-wide-column flex min-h-12 items-center gap-4 py-2 md:min-h-14";

export const APP_SHELL_NAV_CLASS = "hidden flex-1 items-center justify-center gap-2 md:flex";

export const APP_SHELL_USER_MENU_SLOT_CLASS = "ml-auto hidden shrink-0 items-center gap-2 md:flex";

export const APP_SHELL_HEADER_CLASS =
  "sticky top-0 z-10 border-b border-[var(--tend-border-subtle)] bg-card transition-transform duration-[var(--tend-duration-normal)] ease-[var(--tend-ease)] motion-reduce:transition-none md:translate-y-0";

export const APP_SHELL_HEADER_COLLAPSED_CLASS =
  "-translate-y-full pointer-events-none md:pointer-events-auto";

export function AppShell({ children, user, activePath, width = "column" }: AppShellProps) {
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerCollapsed = useShellHeaderCollapsed(menuOpen);

  return (
    <div className="relative flex min-h-screen flex-col">
      {user ? <TimezoneSync /> : null}
      <TendSceneBackground />
      <header
        className={cn(APP_SHELL_HEADER_CLASS, headerCollapsed && APP_SHELL_HEADER_COLLAPSED_CLASS)}
        data-collapsed={headerCollapsed ? "true" : "false"}
        inert={headerCollapsed}
      >
        <div className={APP_SHELL_HEADER_ROW_CLASS}>
          <TendLogoLink />

          <nav aria-label={t("nav.main")} className={APP_SHELL_NAV_CLASS}>
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "shrink-0 whitespace-nowrap rounded-[var(--tend-radius-chip)] border border-transparent px-3 py-1.5 text-sm transition-colors duration-[var(--tend-duration-fast)]",
                  activePath === item.href
                    ? "tend-dew-selected font-medium"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t(item.labelKey)}
              </Link>
            ))}
          </nav>

          <div className={APP_SHELL_USER_MENU_SLOT_CLASS}>
            {user ? <UserMenu onOpenChange={setMenuOpen} /> : null}
          </div>
        </div>
      </header>

      <main
        className={cn(
          width === "wide" ? "tend-wide-column" : "tend-content-column",
          "relative z-10 flex-1 py-6 md:py-10",
        )}
      >
        {children}
      </main>

      <div className="relative z-10 pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <SiteFooter />
      </div>
      <BottomNav activePath={activePath} />
    </div>
  );
}
