import { MutationCache, QueryClient, type DefaultOptions } from "@tanstack/react-query"

import { isPaywallError, openPaywall } from "@/lib/paywall"

const defaultQueryConfig = {
  queries: {
    // Refetching when the tab regains focus is how a feed stays fresh without
    // polling or websockets. It is TanStack's default; don't turn it off.
    refetchOnWindowFocus: true,
    // Fail fast and visibly in development rather than hiding errors behind retries.
    retry: 0,
  },
} satisfies DefaultOptions

export const queryClient = new QueryClient({
  defaultOptions: defaultQueryConfig,
  // Join or start without a subscription: offer to subscribe, wherever the button was.
  mutationCache: new MutationCache({
    onError: (error) => {
      if (isPaywallError(error)) openPaywall()
    },
  }),
})
