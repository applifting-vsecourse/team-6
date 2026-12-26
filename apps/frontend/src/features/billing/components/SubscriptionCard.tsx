import { useTranslation } from "react-i18next"

import { StatusCard, type StatusPill } from "@/components/StatusCard"
import { Button } from "@/components/ui/button"
import { formatCalendarDate } from "@/lib/date"
import { cn } from "@/lib/utils"

import type { BillingStatus } from "@/features/billing/api/billingApi"
import { YearlyPrice } from "@/features/billing/components/YearlyPrice"
import { useBillingPortal, useSubscribe } from "@/features/billing/hooks/useBilling"

const ENDED = ["canceled", "incomplete", "incomplete_expired"]

// The states of Figma B1. Each has its text in `billing.status` and, but for `none`, its pill.
const PILL_TONES = {
  none: null,
  trial: "highlight",
  active: "ok",
  cancelled: "muted",
  paymentFailed: "destructive",
  ended: "muted",
  student: "ok",
  free: "highlight",
} as const satisfies Record<string, StatusPill["tone"] | null>

function getState(status: BillingStatus): keyof typeof PILL_TONES {
  const subscription = status.subscription
  // Access without paying wins over a leftover failing subscription: no "update your card".
  if (status.via === "student" || status.via === "free") return status.via
  if (status.via === "trial" && status.trialEndsAt) return "trial"
  if (!subscription) return "none"
  if (ENDED.includes(subscription.status)) return "ended"
  if (subscription.status === "past_due" || subscription.status === "unpaid") return "paymentFailed"
  return subscription.cancelAtPeriodEnd ? "cancelled" : "active"
}

/** The subscription card once the status is known. */
export function SubscriptionCard({ status }: { status: BillingStatus }) {
  const { t } = useTranslation()
  const subscribe = useSubscribe()
  const portal = useBillingPortal()

  const state = getState(status)
  const subscription = status.subscription
  const canManage = Boolean(subscription && !ENDED.includes(subscription.status))
  const canSubscribe = !canManage && state !== "student" && state !== "free"
  const isFailed = state === "paymentFailed"
  const until = state === "trial" ? status.trialEndsAt : subscription?.periodEnd
  const tone = PILL_TONES[state]

  return (
    <StatusCard
      title={t("billing.title")}
      pill={tone && state !== "none" ? { tone, label: t(`billing.pill.${state}`) } : undefined}
      isDestructive={isFailed}
    >
      {state === "none" || state === "ended" ? <YearlyPrice /> : null}
      <p className={cn("text-compact", isFailed ? "text-foreground" : "text-muted-foreground")}>
        {t(`billing.status.${state}`, { date: until ? formatCalendarDate(until) : "" })}
      </p>
      {state === "active" || state === "cancelled" ? (
        <p className="text-small text-muted-foreground">{t("billing.details")}</p>
      ) : null}
      {canManage ? (
        <Button
          variant={isFailed ? "default" : "outline"}
          onClick={() => portal.mutate()}
          disabled={portal.isPending}
          className={cn("w-full sm:w-auto", !isFailed && "h-11")}
        >
          {portal.isPending ? t("billing.redirecting") : t("billing.manage")}
        </Button>
      ) : canSubscribe ? (
        <Button
          onClick={() => subscribe.mutate()}
          disabled={subscribe.isPending}
          className="w-full sm:w-auto"
        >
          {subscribe.isPending ? t("billing.redirecting") : t("billing.subscribe")}
        </Button>
      ) : null}
    </StatusCard>
  )
}
