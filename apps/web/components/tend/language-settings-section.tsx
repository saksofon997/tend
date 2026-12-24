"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";

const LANGUAGES = [
  { locale: "en", labelKey: "language.english" },
  { locale: "sr", labelKey: "language.serbian" },
] as const;

export function LanguageSettingsSection() {
  const { locale, setLocale, t } = useI18n();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("language.label")}</CardTitle>
        <CardDescription>{t("settings.language.subtitle")}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-1 rounded-[var(--tend-radius-md)] bg-[var(--tend-bg-subtle)] p-1 sm:max-w-xs">
          {LANGUAGES.map((language) => {
            const selected = locale === language.locale;
            return (
              <button
                key={language.locale}
                type="button"
                aria-pressed={selected}
                onClick={() => setLocale(language.locale)}
                className={cn(
                  "min-h-10 rounded-lg border border-transparent text-sm font-medium transition-colors duration-[var(--tend-duration-fast)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected
                    ? "border-[var(--tend-border-subtle)] bg-[var(--tend-bg-raised)] text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t(language.labelKey)}
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
