import { useTranslation } from "react-i18next"

import type { ProfileResponse } from "@/features/profile/api/profileApi"
import { ValueRow } from "@/features/profile/components/profile/ValueRow"
import { formatExpectations, formatFrequency } from "@/features/profile/lib/formatProfile"

/** What you expect from a kvintet, how often to meet, and a note. */
export function ExpectationsSection({ profile }: { profile: ProfileResponse }) {
  const { t } = useTranslation()

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 md:p-5">
      <h2 className="text-h3 font-semibold text-foreground">
        {t("profile.sections.expectations")}
      </h2>
      <dl className="flex flex-col divide-y divide-border">
        <ValueRow
          label={t("profile.rows.expectations")}
          page="expectations"
          value={formatExpectations(profile, t)}
          emptyText={t("profile.empty.expectations")}
        />
        <ValueRow
          label={t("profile.rows.frequency")}
          page="frequency"
          value={formatFrequency(profile, t)}
          emptyText={t("profile.empty.whenAndWhere")}
        />
        <ValueRow
          label={t("profile.rows.note")}
          page="note"
          value={profile?.note?.trim() ?? ""}
          emptyText={t("profile.empty.note")}
        />
      </dl>
    </section>
  )
}
