import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { getErrorMessage } from "@/lib/errorMessage"

import {
  demoAccountsQueryOptions,
  disableBillingDemo,
  enableBillingDemo,
} from "@/features/admin/api/billingDemoApi"

// The admin may have picked their own account, so its subscription is read again too.
function useRefresh() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: demoAccountsQueryOptions().queryKey }),
      queryClient.invalidateQueries({ queryKey: ["billing"] }),
    ])
}

export function useEnableBillingDemo() {
  return useMutation({ mutationFn: enableBillingDemo, onSettled: useRefresh() })
}

export function useDisableBillingDemo() {
  return useMutation({
    mutationFn: disableBillingDemo,
    onError: (error) => toast.error(getErrorMessage(error)),
    onSettled: useRefresh(),
  })
}
