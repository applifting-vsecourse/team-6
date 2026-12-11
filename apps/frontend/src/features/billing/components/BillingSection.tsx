import { useId } from "react"
import { useQuery } from "@tanstack/react-query"
import type { TFunction } from "i18next"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatLongDate } from "@/lib/date"

import { billingStatusQueryOptions, type BillingStatus } from "@/features/billing/api/billingApi"
import { useBillingPortal, useSubscribe } from "@/features/billing/hooks/useBilling"

const TEXT = "text-small text-muted-foreground md:text-compact"

const ENDED = ["canceled", "incomplete", "incomplete_expired"]

function describe(status: BillingStatus, t: TFunction) {
  const subscription = status.subscription
  const date = subscription?.periodEnd ? formatLongDate(subscription.periodEnd) : ""
  // Access without paying wins over a leftover failing subscription: no "update your card".
  if (status.via === "student") return t("billing.status.student")
  if (status.via === "free") return t("billing.status.free")
  if (status.via === "trial" && status.trialEndsAt) {
    return t("billing.status.trial", { date: formatLongDate(status.trialEndsAt) })
  }
  if (!subscription || ENDED.includes(subscription.status)) {
    return subscription ? t("billing.status.ended") : t("billing.status.none")
  }
  if (subscription.status === "past_due" || subscription.status === "unpaid") {
    return t("billing.status.paymentFailed")
  }
  return subscription.cancelAtPeriodEnd
    ? t("billing.status.cancelled", { date })
    : t("billing.status.active", { date })
}

/** "Subscription" on the profile page; hidden while billing is not switched on. */
export function BillingSection() {
  const { t } = useTranslation()
  const titleId = useId()
  const status = useQuery(billingStatusQueryOptions())
  const subscribe = useSubscribe()
  const portal = useBillingPortal()

  if (status.isSuccess && !status.data.enabled) return null

  const subscription = status.data?.subscription
  const canManage = Boolean(subscription && !ENDED.includes(subscription.status))
  const isFree = status.data?.via === "student" || status.data?.via === "free"
  const canSubscribe = !canManage && !isFree

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col items-start gap-2.5 border-t border-border pt-5 md:pt-6"
    >
      <h2
        id={titleId}
        className="text-h3 font-semibold text-foreground"
      >
        {t("billing.title")}
      </h2>
      {status.isPending ? (
        <Skeleton className="h-10 w-full" />
      ) : status.isError ? (
        <>
          <p className={TEXT}>{t("billing.loadError")}</p>
          <Button
            variant="outline"
            onClick={() => void status.refetch()}
          >
            {t("billing.retry")}
          </Button>
        </>
      ) : (
        <>
          <p className={TEXT}>{describe(status.data, t)}</p>
          {canManage ? (
            <Button
              variant="outline"
              onClick={() => portal.mutate()}
              disabled={portal.isPending}
            >
              {portal.isPending ? t("billing.redirecting") : t("billing.manage")}
            </Button>
          ) : canSubscribe ? (
            <Button
              variant="outline"
              onClick={() => subscribe.mutate()}
              disabled={subscribe.isPending}
            >
              {subscribe.isPending ? t("billing.redirecting") : t("billing.subscribe")}
            </Button>
          ) : null}
        </>
      )}
    </section>
  )
}
