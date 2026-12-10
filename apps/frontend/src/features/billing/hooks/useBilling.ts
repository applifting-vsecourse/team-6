import { useMutation } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

import { getErrorMessage } from "@/lib/errorMessage"

import { openBillingPortal, startCheckout } from "@/features/billing/api/billingApi"

// Leaves the app for a Stripe-hosted page and comes back to where the person was.
function useStripeRedirect(create: (returnTo: string, locale: string) => Promise<string>) {
  const { i18n } = useTranslation()
  return useMutation({
    mutationFn: () => create(window.location.href, i18n.resolvedLanguage ?? "auto"),
    onSuccess: (url) => window.location.assign(url),
    onError: (error) => toast.error(getErrorMessage(error)),
  })
}

export const useSubscribe = () => useStripeRedirect(startCheckout)

export const useBillingPortal = () => useStripeRedirect(openBillingPortal)
