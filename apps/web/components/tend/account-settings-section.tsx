"use client";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useSignOut } from "@/lib/auth/use-sign-out";
import { useI18n } from "@/lib/i18n/client";
import { ChevronRight, Clock, LogOut } from "lucide-react";
import Link from "next/link";

interface AccountSettingsSectionProps {
  user: { displayName: string; email: string };
}

export function AccountSettingsSection({ user }: AccountSettingsSectionProps) {
  const { t } = useI18n();
  const { signOut, signingOut, signOutFailed } = useSignOut();

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 p-5">
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-xl font-medium">{user.displayName}</h2>
          <p className="truncate text-sm text-muted-foreground">{user.email}</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          className="-mr-2 min-h-11 px-2"
          disabled={signingOut}
          onClick={() => void signOut()}
        >
          <LogOut className="size-4" strokeWidth={1.5} aria-hidden />
          {signingOut ? t("settings.signingOut") : t("settings.signOut")}
        </Button>
      </div>
      {signOutFailed && (
        <div className="px-5 pb-5">
          <Alert variant="error">{t("settings.signOutFailed")}</Alert>
        </div>
      )}
      <Link
        href="/settings/availability"
        className="flex min-h-14 items-center gap-3 border-t border-[var(--tend-border-subtle)] px-5 py-3 transition-colors duration-[var(--tend-duration-fast)] hover:bg-[var(--tend-bg-raised)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <Clock className="size-5 shrink-0 text-primary" strokeWidth={1.5} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{t("availability.title")}</span>
          <span className="block text-pretty text-sm text-muted-foreground">
            {t("settings.availability.hint")}
          </span>
        </span>
        <ChevronRight
          className="size-4 shrink-0 text-muted-foreground"
          strokeWidth={1.5}
          aria-hidden
        />
      </Link>
    </Card>
  );
}
