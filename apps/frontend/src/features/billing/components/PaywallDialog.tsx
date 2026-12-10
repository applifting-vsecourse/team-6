import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { formatNumber } from "@/lib/date"
import { closePaywall, usePaywallOpen } from "@/lib/paywall"

import { priceQueryOptions } from "@/features/billing/api/billingApi"
import { useSubscribe } from "@/features/billing/hooks/useBilling"

// Opened by the query client whenever the server answers `subscription_required` (lib/paywall.ts).
export function PaywallDialog() {
  const { t } = useTranslation()
  const isOpen = usePaywallOpen()
  const price = useQuery({ ...priceQueryOptions(), enabled: isOpen })
  const subscribe = useSubscribe()

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(isNextOpen) => {
        if (!isNextOpen) closePaywall()
      }}
    >
      <DialogContent isBottomSheet>
        <DialogHeader className="gap-2 text-center sm:text-left">
          <DialogTitle className="text-h2 font-semibold text-foreground">
            {t("billing.paywall.title")}
          </DialogTitle>
          <DialogDescription className="text-compact text-muted-foreground sm:text-body">
            {t("billing.paywall.description")}
          </DialogDescription>
        </DialogHeader>

        {price.isPending ? (
          <Skeleton className="h-8 w-40" />
        ) : price.isSuccess ? (
          <p className="text-heading font-semibold text-foreground">
            {t("billing.paywall.price", {
              price: formatNumber(price.data.amount, {
                style: "currency",
                currency: price.data.currency,
              }),
            })}
          </p>
        ) : null}
        <p className="text-small text-muted-foreground">{t("billing.paywall.company")}</p>

        <DialogFooter className="mt-2 flex flex-col gap-2.5 sm:flex-row sm:justify-end">
          <Button
            variant="ghost"
            asChild
            className="w-full sm:w-auto"
          >
            <Link
              to="/profile"
              onClick={closePaywall}
            >
              {t("billing.paywall.student")}
            </Link>
          </Button>
          <Button
            onClick={() => subscribe.mutate()}
            disabled={subscribe.isPending}
            className="w-full sm:w-auto"
          >
            {subscribe.isPending ? t("billing.redirecting") : t("billing.subscribe")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
