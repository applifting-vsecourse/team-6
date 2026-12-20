import { useTranslation } from "react-i18next"

import type { ProfileResponse } from "@/features/profile/api/profileApi"
import { ValueRow } from "@/features/profile/components/profile/ValueRow"
import { formatDays, formatPlace, formatTimes } from "@/features/profile/lib/formatProfile"

/** Every answer has its own onboarding page, so its own Edit. */
export function WhenAndWhereSection({ profile }: { profile: ProfileResponse }) {
  const { t } = useTranslation()

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 md:p-5">
      <h2 className="text-h3 font-semibold text-foreground">
        {t("profile.sections.whenAndWhere")}
      </h2>
      <dl className="flex flex-col divide-y divide-border">
        <ValueRow
          label={t("profile.rows.days")}
          page="days"
          value={formatDays(profile, t)}
          emptyText={t("profile.empty.whenAndWhere")}
        />
        <ValueRow
          label={t("profile.rows.time")}
          page="time"
          value={formatTimes(profile, t)}
          emptyText={t("profile.empty.whenAndWhere")}
        />
        <ValueRow
          label={t("profile.rows.place")}
          page="place"
          value={formatPlace(profile, t)}
          emptyText={t("profile.empty.whenAndWhere")}
        />
      </dl>
    </section>
  )
}
