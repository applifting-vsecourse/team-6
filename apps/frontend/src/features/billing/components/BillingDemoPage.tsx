import { useMutation } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { getErrorMessage } from "@/lib/errorMessage"

import { setDemoState, type BillingStatus, type DemoState } from "@/features/billing/api/billingApi"
import { YearlyPrice } from "@/features/billing/components/YearlyPrice"

function getDemoState({ subscription }: BillingStatus): DemoState {
  if (!subscription) return "NONE"
  if (subscription.status === "past_due") return "PAYMENT_FAILED"
  return subscription.cancelAtPeriodEnd ? "CANCELLED" : "ACTIVE"
}

/** Stands in for Stripe's checkout and portal in a presentation. Takes no card and says it is a demo. */
export function BillingDemoPage({ status, returnTo }: { status: BillingStatus; returnTo: string }) {
  const { t } = useTranslation()
  const state = getDemoState(status)
  // A full load, like the way back from Stripe: every page then asks for the new status.
  const goBack = () => window.location.assign(returnTo)
  const change = useMutation({
    mutationFn: setDemoState,
    onSuccess: goBack,
    onError: (error) => toast.error(getErrorMessage(error)),
  })
  const isBusy = change.isPending || change.isSuccess

  const action = (next: DemoState, label: string, variant?: "outline" | "ghost") => (
    <Button
      variant={variant}
      disabled={isBusy}
      onClick={() => change.mutate(next)}
    >
      {label}
    </Button>
  )

  return (
    <div className="mx-auto flex w-full max-w-120 flex-col gap-6 px-4 py-7 md:py-12">
      <div className="flex flex-col items-start gap-3">
        <Badge variant="secondary">{t("billing.demo.badge")}</Badge>
        <h1 className="text-h1-mobile md:text-h1">{t(`billing.demo.title.${state}`)}</h1>
        <p className="text-compact text-muted-foreground md:text-lead">
          {t("billing.demo.description")}
        </p>
      </div>
      <YearlyPrice />
      <div className="flex flex-col gap-2.5">
        {state === "NONE" || state === "PAYMENT_FAILED"
          ? action("ACTIVE", t("billing.demo.pay"))
          : null}
        {state === "CANCELLED" ? action("ACTIVE", t("billing.demo.renew")) : null}
        {state === "ACTIVE" ? (
          <>
            {action("CANCELLED", t("billing.demo.cancel"), "outline")}
            {action("PAYMENT_FAILED", t("billing.demo.fail"), "outline")}
          </>
        ) : null}
        {state === "NONE" ? null : action("NONE", t("billing.demo.restart"), "outline")}
        <Button
          variant="ghost"
          disabled={isBusy}
          onClick={goBack}
        >
          {t("billing.demo.back")}
        </Button>
      </div>
    </div>
  )
}
