import { useTranslation } from "react-i18next"

import type { KvintetDetails } from "@/features/kvintet/api/kvintetApi"
import { formatSharedPreferences } from "@/features/kvintet/lib/formatPreferences"

/** The days and parts of the day that suit every member, never a place. */
export function CommonTime({ kvintet }: { kvintet: KvintetDetails }) {
  const { t } = useTranslation()
  const prefs = kvintet.commonPreferences
  const when = prefs
    ? formatSharedPreferences(
        { commonAvailability: prefs, meetingFrequency: prefs.meetingFrequency },
        t,
      )
    : ""
  if (!when) return null
  return (
    <p className="rounded-lg border border-border bg-card px-5 py-3.5 text-compact text-muted-foreground">
      {t("overview.commonTime")} <span className="font-medium text-foreground">{when}</span>
    </p>
  )
}
