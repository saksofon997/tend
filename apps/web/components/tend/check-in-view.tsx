"use client";

import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { CheckInPeriodFilter } from "@/components/tend/check-in-period-filter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatRow } from "@/components/ui/stat-row";
import { useI18n } from "@/lib/i18n/client";
import { LIFE_AREA_TRANSLATION_KEYS, WEEKDAY_TRANSLATION_KEYS } from "@/lib/i18n/labels";
import { cn } from "@/lib/utils";
import type { CheckInPeriod, CheckInSummary } from "@tend/domain";
import { weekOrder, weeklySupportTone } from "@tend/domain";
import { CalendarDays, HeartHandshake, Leaf, ListChecks } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

interface CheckInViewProps {
  user: { displayName: string };
  period: CheckInPeriod;
  summary: CheckInSummary;
}

export function CheckInView({ user, period, summary }: CheckInViewProps) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const hasHistory = summary.totalTends > 0;
  const tone = weeklySupportTone(summary.totalTends);
  const noteKey =
    tone === "quiet"
      ? "checkIn.note.quiet"
      : tone === "present"
        ? "checkIn.note.present"
        : "checkIn.note.steady";

  return (
    <AppShell user={user} activePath="/check-in" width="wide">
      <PageHeader
        title={t("checkIn.title")}
        subtitle={t("checkIn.subtitle")}
        action={
          <Button asChild variant="secondary" className="md:hidden">
            <Link href="/history">
              <ListChecks aria-hidden className="size-4" strokeWidth={1.5} />
              {t("checkIn.openActivity")}
            </Link>
          </Button>
        }
      />

      <div className="flex flex-col gap-4">
        <CheckInPeriodFilter
          period={period}
          onChange={(nextPeriod) => {
            router.replace(nextPeriod === "week" ? "/check-in" : `/check-in?period=${nextPeriod}`);
          }}
        />

        <Card className="flex flex-col gap-4 p-4 sm:p-6">
          <StatRow
            stats={[
              {
                label: t("checkIn.stat.tendingLogged.label"),
                value: summary.totalTends.toString(),
              },
              { label: t("checkIn.stat.careDays.label"), value: summary.careDays.toString() },
              { label: t("checkIn.stat.shared.label"), value: summary.sharedItemCount.toString() },
            ]}
          />
          <p className="border-t border-[var(--tend-border-subtle)] pt-3 text-center text-sm text-muted-foreground text-pretty">
            {t(noteKey)}
          </p>
        </Card>

        <div className="grid items-start gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{t("checkIn.patterns.title")}</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-[var(--tend-border-subtle)] pb-2">
              <PatternRow
                icon={<ListChecks aria-hidden className="size-4" strokeWidth={1.5} />}
                label={t("checkIn.pattern.mostTended.label")}
                value={
                  summary.mostTendedItem
                    ? summary.mostTendedItem.name
                    : t("checkIn.pattern.mostTended.empty")
                }
                detail={
                  summary.mostTendedItem
                    ? t("checkIn.tendedMoments", { count: summary.mostTendedItem.count })
                    : t("checkIn.pattern.mostTended.emptyDetail")
                }
              />
              <PatternRow
                icon={<HeartHandshake aria-hidden className="size-4" strokeWidth={1.5} />}
                label={t("checkIn.pattern.with.label")}
                value={summary.mostTendedWith?.displayName ?? t("checkIn.pattern.with.empty")}
                detail={
                  summary.mostTendedWith
                    ? t("checkIn.sharedTendedMoments", { count: summary.mostTendedWith.count })
                    : t("checkIn.pattern.with.emptyDetail")
                }
              />
              <PatternRow
                icon={<Leaf aria-hidden className="size-4" strokeWidth={1.5} />}
                label={t("checkIn.pattern.area.label")}
                value={
                  summary.mostTendedLifeArea
                    ? t(LIFE_AREA_TRANSLATION_KEYS[summary.mostTendedLifeArea.lifeArea])
                    : t("checkIn.pattern.area.empty")
                }
                detail={
                  summary.mostTendedLifeArea
                    ? t("checkIn.tendedMoments", { count: summary.mostTendedLifeArea.count })
                    : t("checkIn.pattern.area.emptyDetail")
                }
              />
              <PatternRow
                icon={<CalendarDays aria-hidden className="size-4" strokeWidth={1.5} />}
                label={t("checkIn.pattern.day.label")}
                value={
                  summary.mostActiveWeekday
                    ? t(WEEKDAY_TRANSLATION_KEYS[summary.mostActiveWeekday.weekday])
                    : t("checkIn.pattern.day.empty")
                }
                detail={
                  summary.mostActiveWeekday
                    ? t("checkIn.tendedMoments", { count: summary.mostActiveWeekday.count })
                    : t("checkIn.pattern.day.emptyDetail")
                }
              />
            </CardContent>
          </Card>

          <div className="flex flex-col gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">{t("checkIn.weekday.title")}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-7 gap-2" aria-label={t("checkIn.weekday.label")}>
                  {weekOrder(summary.weekdayCounts, locale).map((entry) => {
                    const active = entry.count > 0;
                    return (
                      <div key={entry.weekday} className="min-w-0 text-center">
                        <div
                          className={cn(
                            "flex min-h-10 items-center justify-center border px-1 text-sm",
                            "tend-thought-inset",
                            active
                              ? "border-[var(--tend-status-fresh)] bg-[var(--tend-status-fresh-bg)] text-[var(--tend-status-fresh)]"
                              : "border-border bg-muted/50 text-muted-foreground",
                          )}
                        >
                          {entry.count}
                        </div>
                        <div className="mt-2 truncate text-muted-foreground text-xs">
                          {weekdayShortLabel(t(WEEKDAY_TRANSLATION_KEYS[entry.weekday]))}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {!hasHistory ? (
                  <p className="mt-4 text-muted-foreground text-sm">{t("checkIn.weekday.empty")}</p>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">{t("checkIn.rightNow.title")}</CardTitle>
              </CardHeader>
              <CardContent>
                <StatRow
                  stats={[
                    {
                      label: t("sections.needsAttention"),
                      value: summary.attentionCounts.needsAttention.toString(),
                    },
                    {
                      label: t("sections.gettingStale"),
                      value: summary.attentionCounts.gettingStale.toString(),
                    },
                    { label: t("status.fresh"), value: summary.attentionCounts.fresh.toString() },
                  ]}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function PatternRow({
  detail,
  icon,
  label,
  value,
}: {
  detail: string;
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex gap-3 py-3 first:pt-0">
      <div className="mt-0.5 text-primary">{icon}</div>
      <div className="min-w-0">
        <div className="text-muted-foreground text-xs">{label}</div>
        <div className="mt-0.5 break-words font-display text-lg leading-snug text-foreground">
          {value}
        </div>
        <div className="mt-0.5 text-muted-foreground text-xs">{detail}</div>
      </div>
    </div>
  );
}

function weekdayShortLabel(label: string) {
  return label.slice(0, 3);
}
