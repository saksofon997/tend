import { ActivityView } from "@/components/tend/activity-view";
import { loadActivityPage } from "@/lib/activity/load";
import { validateSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "History · Tend",
};

export default async function HistoryPage() {
  const { user } = await validateSession();

  if (!user) {
    redirect("/login");
  }

  const initialPage = await loadActivityPage(getDb(), user.id);

  return <ActivityView user={{ displayName: user.displayName }} initialPage={initialPage} />;
}
