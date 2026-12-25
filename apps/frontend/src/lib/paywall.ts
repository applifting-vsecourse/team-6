import { useEffect, useSyncExternalStore } from "react"
import { useQuery } from "@tanstack/react-query"
import { HTTPError } from "ky"

import { api } from "@/lib/api-client"

// The server answers 402 `subscription_required` when someone without access joins or starts a
// kvintet (#253). The query client's mutation cache opens the paywall from any feature; the dialog
// is mounted once at the root, so no feature has to import billing.

let isOpen = false
const listeners = new Set<() => void>()

const setOpen = (isNextOpen: boolean) => {
  isOpen = isNextOpen
  listeners.forEach((listener) => listener())
}

export const openPaywall = () => setOpen(true)
export const closePaywall = () => setOpen(false)

export const usePaywallOpen = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    () => isOpen,
  )

/**
 * For a form that would end in that 402: opens the paywall in its place, so nobody fills it in for
 * nothing. True means keep the form closed. If the check fails the form opens and the 402 decides.
 */
export function usePaywallInsteadOf(isOpen: boolean, onOpenChange: (isOpen: boolean) => void) {
  const access = useQuery({
    // Asked ahead of the click. Its own key: the billing feature caches the whole answer.
    queryKey: ["billing", "access"],
    queryFn: async () =>
      (await api.get("me/billing").json<{ hasAccess: boolean }>()).hasAccess !== false,
  })
  const isBlocked = access.data === false

  useEffect(() => {
    if (!isOpen || !isBlocked) return
    onOpenChange(false)
    openPaywall()
  }, [isOpen, isBlocked, onOpenChange])

  return isBlocked
}

export const isPaywallError = (error: unknown) =>
  error instanceof HTTPError &&
  (error.data as { code?: string } | undefined)?.code === "subscription_required"
