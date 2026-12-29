import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

import { getErrorMessage } from "@/lib/errorMessage"

import {
  billingStatusQueryOptions,
  openBillingPortal,
  startCheckout,
} from "@/features/billing/api/billingApi"

// Leaves the app for a Stripe-hosted page and comes back to where the person was.
// A demo account goes to our simulated page instead, the same way.
function useStripeRedirect(create: (returnTo: string, locale: string) => Promise<string>) {
  const { i18n } = useTranslation()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const { href } = window.location
      const status = await queryClient.fetchQuery({
        ...billingStatusQueryOptions(),
        staleTime: 0,
      })
      if (status.demo) return `/billing-demo?returnTo=${encodeURIComponent(href)}`
      return create(href, i18n.resolvedLanguage ?? "auto")
    },
    onSuccess: (url) => window.location.assign(url),
    onError: (error) => toast.error(getErrorMessage(error)),
  })
}

export const useSubscribe = () => useStripeRedirect(startCheckout)

export const useBillingPortal = () => useStripeRedirect(openBillingPortal)
