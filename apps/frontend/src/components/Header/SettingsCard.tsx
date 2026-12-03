import { useTranslation } from "react-i18next"

import { LanguageSwitcher } from "@/components/Header/LanguageSwitcher"
import { ThemeSwitcher } from "@/components/Header/ThemeSwitcher"

const ROW = "flex items-center justify-between px-3.5 py-2.5 short:py-1.5"

/** Language and theme on a phone: in the menu, and on the profile page. */
export function SettingsCard() {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col divide-y divide-border rounded-lg border border-border">
      <div className={ROW}>
        <span className="text-compact text-foreground">{t("common.language")}</span>
        <LanguageSwitcher variant="pills" />
      </div>
      <div className={ROW}>
        <span className="text-compact text-foreground">{t("common.theme")}</span>
        <ThemeSwitcher variant="pills" />
      </div>
    </div>
  )
}
