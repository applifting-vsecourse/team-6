import { useSyncExternalStore } from "react"
import { HTTPError } from "ky"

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

export const isPaywallError = (error: unknown) =>
  error instanceof HTTPError &&
  (error.data as { code?: string } | undefined)?.code === "subscription_required"
