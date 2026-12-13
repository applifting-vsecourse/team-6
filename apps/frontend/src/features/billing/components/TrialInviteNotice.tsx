import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { getErrorMessage } from "@/lib/errorMessage"

import { trialInviteQueryOptions } from "@/features/billing/api/billingApi"

/**
 * On sign-up through an invite link (#256): whether it gives a month free, and if not, why.
 * The server decides again at sign-up; this only tells the person beforehand.
 */
export function TrialInviteNotice({ code }: { code: string }) {
  const { t } = useTranslation()
  const invite = useQuery(trialInviteQueryOptions(code))

  if (invite.isPending) return null

  return invite.isSuccess ? (
    <p
      role="status"
      className="rounded-lg bg-highlight-soft px-4 py-3 text-small text-foreground"
    >
      {t("billing.trial.invite")}
    </p>
  ) : (
    <p
      role="status"
      className="rounded-lg border border-border px-4 py-3 text-small text-muted-foreground"
    >
      {getErrorMessage(invite.error)} {t("billing.trial.signUpAnyway")}
    </p>
  )
}
