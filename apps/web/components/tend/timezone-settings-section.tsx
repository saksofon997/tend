"use client";

import { FormField } from "@/components/forms/form-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { useI18n } from "@/lib/i18n/client";
import { TIMEZONE_AUTOSYNC_KEY, browserTimeZone } from "@/lib/users/browser-timezone";
import { listTimeZones } from "@/lib/users/timezones";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

export function TimezoneSettingsSection() {
  const router = useRouter();
  const { t } = useI18n();
  const deviceTimeZone = useMemo(() => browserTimeZone(), []);
  const [timezone, setTimezone] = useState(deviceTimeZone);
  const [savedTimezone, setSavedTimezone] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const options = useMemo(
    () => listTimeZones([timezone, deviceTimeZone, savedTimezone ?? ""]),
    [deviceTimeZone, savedTimezone, timezone],
  );

  useEffect(() => {
    let mounted = true;

    async function loadSettings() {
      try {
        const response = await fetch("/api/v1/settings");
        if (!response.ok) {
          throw new Error("load-failed");
        }

        const body = (await response.json()) as { settings: { timezone: string } };
        if (mounted) {
          setTimezone(body.settings.timezone);
          setSavedTimezone(body.settings.timezone);
        }
      } catch {
        if (mounted) {
          setError(t("errors.settings.load"));
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void loadSettings();

    function handleSynced() {
      void loadSettings();
    }

    window.addEventListener("tend:timezone-synced", handleSynced);
    return () => {
      mounted = false;
      window.removeEventListener("tend:timezone-synced", handleSynced);
    };
  }, [t]);

  async function saveTimezone(nextTimezone = timezone) {
    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      const response = await fetch("/api/v1/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timezone: nextTimezone }),
      });

      if (!response.ok) {
        throw new Error("save-failed");
      }

      const body = (await response.json()) as { settings: { timezone: string } };
      setTimezone(body.settings.timezone);
      setSavedTimezone(body.settings.timezone);
      window.localStorage.setItem(TIMEZONE_AUTOSYNC_KEY, "1");
      setMessage(t("settings.timezone.saved"));
      router.refresh();
    } catch {
      setError(t("errors.settings.save"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("settings.timezone.title")}</CardTitle>
        <CardDescription>{t("settings.timezone.subtitle")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <FormField id="settings-timezone" label={t("settings.timezone.label")}>
          <Select
            id="settings-timezone"
            value={timezone}
            disabled={loading || saving}
            onChange={(event) => {
              setTimezone(event.target.value);
              setMessage(null);
              setError(null);
            }}
          >
            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
        </FormField>
        {message ? (
          <Alert>
            <AlertDescription>{message}</AlertDescription>
          </Alert>
        ) : null}
        {error ? (
          <Alert variant="error">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            onClick={() => void saveTimezone()}
            disabled={loading || saving || timezone === savedTimezone}
          >
            {saving ? t("settings.timezone.saving") : t("settings.timezone.save")}
          </Button>
          {deviceTimeZone !== timezone ? (
            <Button
              type="button"
              variant="secondary"
              disabled={loading || saving}
              onClick={() => {
                setTimezone(deviceTimeZone);
                void saveTimezone(deviceTimeZone);
              }}
            >
              {t("settings.timezone.useDevice")}
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
