/**
 * Supported interface languages. English is the default; every other
 * language is a full translation (src/locales/<code>.json).
 * `tag` is the BCP-47 locale used for number/date formatting. Arabic
 * uses Western digits ("nu-latn") so amounts stay easy to scan.
 */
export const LANGUAGES = [
  { code: "en", name: "English", tag: "en-US", dir: "ltr" },
  { code: "es", name: "Español", tag: "es-ES", dir: "ltr" },
  { code: "fr", name: "Français", tag: "fr-FR", dir: "ltr" },
  { code: "de", name: "Deutsch", tag: "de-DE", dir: "ltr" },
  { code: "pt", name: "Português", tag: "pt-BR", dir: "ltr" },
  { code: "ru", name: "Русский", tag: "ru-RU", dir: "ltr" },
  { code: "tr", name: "Türkçe", tag: "tr-TR", dir: "ltr" },
  { code: "ar", name: "العربية", tag: "ar-u-nu-latn", dir: "rtl" },
  { code: "zh", name: "简体中文", tag: "zh-CN", dir: "ltr" },
  { code: "ja", name: "日本語", tag: "ja-JP", dir: "ltr" },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];

export const DEFAULT_LANGUAGE: LanguageCode = "en";

/** Turn anything stored or passed in (including old values) into a supported code. */
export function normalizeLanguage(value: string | undefined | null): LanguageCode {
  const found = LANGUAGES.find((l) => l.code === value);
  return found ? found.code : DEFAULT_LANGUAGE;
}

export function intlTag(value: string | undefined | null): string {
  return LANGUAGES.find((l) => l.code === normalizeLanguage(value))!.tag;
}

export function textDirection(value: string | undefined | null): "ltr" | "rtl" {
  return LANGUAGES.find((l) => l.code === normalizeLanguage(value))!.dir;
}
