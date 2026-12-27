import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { Skeleton } from "@/components/ui/skeleton"
import { formatNumber } from "@/lib/date"

import { priceQueryOptions } from "@/features/billing/api/billingApi"

export function YearlyPrice() {
  const { t } = useTranslation()
  const price = useQuery(priceQueryOptions())

  if (price.isPending) return <Skeleton className="h-7 w-48 rounded-sm bg-secondary" />
  // Without it the card still says what to do, and Stripe shows the price before paying.
  if (price.isError) return null

  return (
    <p className="flex flex-wrap items-baseline gap-x-1.5 text-small text-muted-foreground">
      <span className="text-h2 font-semibold text-foreground">
        {formatNumber(price.data.amount, { style: "currency", currency: price.data.currency })}
      </span>
      <span>{t("billing.priceNote")}</span>
    </p>
  )
}
