import { AppShell } from "@/components/layout/app-shell";
import { SettingsPageHeader } from "@/components/layout/settings-page-header";
import { AccountSettingsSection } from "@/components/tend/account-settings-section";
import { LanguageSettingsSection } from "@/components/tend/language-settings-section";
import { ResetTendSection } from "@/components/tend/reset-tend-section";
import { TimezoneSettingsSection } from "@/components/tend/timezone-settings-section";
import { validateSession } from "@/lib/auth/session";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Settings · Tend",
};

export default async function SettingsPage() {
  const { user } = await validateSession();

  if (!user) {
    redirect("/login");
  }

  return (
    <AppShell user={{ displayName: user.displayName }} activePath="/settings">
      <SettingsPageHeader />
      <div className="flex flex-col gap-4">
        <AccountSettingsSection user={{ displayName: user.displayName, email: user.email }} />
        <LanguageSettingsSection />
        <TimezoneSettingsSection />
        <ResetTendSection />
      </div>
    </AppShell>
  );
}
