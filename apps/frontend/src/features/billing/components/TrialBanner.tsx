import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { formatCalendarDate } from "@/lib/date"

import { billingStatusQueryOptions } from "@/features/billing/api/billingApi"

/** "A month free" on every signed-in page while an invite trial runs (#256). */
export function TrialBanner() {
  const { t } = useTranslation()
  const status = useQuery(billingStatusQueryOptions())

  if (status.data?.via !== "trial" || !status.data.trialEndsAt) return null

  return (
    <p
      role="status"
      className="border-b border-border bg-highlight-soft px-4 py-2.5 text-center text-small text-foreground"
    >
      {t("billing.trial.banner", { date: formatCalendarDate(status.data.trialEndsAt) })}
    </p>
  )
}
