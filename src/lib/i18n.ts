import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { DEFAULT_LANGUAGE, normalizeLanguage, textDirection } from "./languages";
import en from "../locales/en.json";
import es from "../locales/es.json";
import fr from "../locales/fr.json";
import de from "../locales/de.json";
import pt from "../locales/pt.json";
import ru from "../locales/ru.json";
import tr from "../locales/tr.json";
import ar from "../locales/ar.json";
import zh from "../locales/zh.json";
import ja from "../locales/ja.json";

const resources = {
  en: { translation: en },
  es: { translation: es },
  fr: { translation: fr },
  de: { translation: de },
  pt: { translation: pt },
  ru: { translation: ru },
  tr: { translation: tr },
  ar: { translation: ar },
  zh: { translation: zh },
  ja: { translation: ja },
};

i18n.use(initReactI18next).init({
  resources,
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  interpolation: { escapeValue: false },
});

/** Keep <html dir> / <html lang> in sync with the active language. */
export function applyDocumentDirection(language: string) {
  const code = normalizeLanguage(language);
  document.documentElement.lang = code;
  document.documentElement.dir = textDirection(code);
}

export default i18n;
