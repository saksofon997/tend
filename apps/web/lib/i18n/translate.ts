import { type Locale, type TranslationKey, dictionaries } from "./dictionaries";

export function isLocale(value: string | null | undefined): value is Locale {
  return value === "en" || value === "sr";
}

export function localeOrEnglish(value: string | null | undefined): Locale {
  return isLocale(value) ? value : "en";
}

export function translate(
  locale: Locale,
  key: TranslationKey,
  params: Record<string, string | number> = {},
): string {
  let value = dictionaries[locale][key] ?? dictionaries.en[key];

  for (const [paramKey, paramValue] of Object.entries(params)) {
    // A replacer function keeps "$&" or "$$" in user-entered names literal.
    value = value.replace(`{{${paramKey}}}`, () => String(paramValue));
  }

  return value;
}
