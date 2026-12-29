import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { StatusCard } from "@/components/StatusCard"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

import { billingStatusQueryOptions } from "@/features/billing/api/billingApi"
import { SubscriptionCard } from "@/features/billing/components/SubscriptionCard"

/** "Subscription" on the profile page; hidden while billing is not switched on. */
export function BillingSection() {
  const { t } = useTranslation()
  const status = useQuery(billingStatusQueryOptions())

  if (status.isSuccess) {
    return status.data.enabled ? <SubscriptionCard status={status.data} /> : null
  }

  return (
    <StatusCard title={t("billing.title")}>
      {status.isPending ? (
        <Skeleton className="h-10 w-full rounded-sm bg-secondary" />
      ) : (
        <>
          <p className="text-compact text-muted-foreground">{t("billing.loadError")}</p>
          <Button
            variant="outline"
            onClick={() => void status.refetch()}
            className="h-11 w-full sm:w-auto"
          >
            {t("billing.retry")}
          </Button>
        </>
      )}
    </StatusCard>
  )
}
