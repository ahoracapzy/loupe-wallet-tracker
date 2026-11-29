import { useTranslation } from "react-i18next";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, Label } from "@/components/ui/input";
import { useSettings } from "@/hooks/useSettings";
import { updateSettings } from "@/lib/db";
import i18n, { applyDocumentDirection } from "@/lib/i18n";
import { LANGUAGES, type LanguageCode } from "@/lib/languages";
import type { ThemeMode } from "@/types";
import { BackupCard } from "./BackupCard";
import { PinCard } from "./PinCard";
import { DataSourcesCard } from "./DataSourcesCard";
import { UpdateCard } from "./UpdateCard";
import { AlertsCard } from "./AlertsCard";


export function SettingsPage() {
  const { t } = useTranslation();
  const settings = useSettings();

  async function onLanguageChange(language: LanguageCode) {
    await updateSettings({ language });
    await i18n.changeLanguage(language);
    applyDocumentDirection(language);
  }

  async function onThemeChange(theme: ThemeMode) {
    await updateSettings({ theme });
    document.documentElement.dataset.theme = theme;
  }

  return (
    <div className="max-w-4xl gap-4 lg:columns-2 [&>*]:mb-4 [&>*]:break-inside-avoid">
      <Card>
        <CardHeader>
          <CardTitle>{t("settings.title")}</CardTitle>
        </CardHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="language">{t("settings.language")}</Label>
            <Select
              id="language"
              value={settings.language}
              onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <Label htmlFor="theme">{t("settings.theme")}</Label>
            <Select
              id="theme"
              value={settings.theme}
              onChange={(e) => onThemeChange(e.target.value as ThemeMode)}
            >
              <option value="dark">{t("settings.themeDark")}</option>
              <option value="light">{t("settings.themeLight")}</option>
            </Select>
          </div>
        </div>
      </Card>
      <DataSourcesCard />
      <AlertsCard />
      <PinCard />
      <BackupCard />
      <UpdateCard />
    </div>
  );
}
