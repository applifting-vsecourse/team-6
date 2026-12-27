import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"

export const billingStatusSchema = z.object({
  enabled: z.boolean(),
  hasAccess: z.boolean(),
  via: z.enum(["student", "subscription", "free", "trial"]).nullable(),
  subscription: z
    .object({
      status: z.string(),
      periodEnd: z.string().nullable(),
      cancelAtPeriodEnd: z.boolean(),
    })
    .nullable(),
  trialEndsAt: z.string().nullable(),
  /** Simulated for a presentation; missing from a backend older than this page. */
  demo: z.boolean().default(false),
})

export type BillingStatus = z.infer<typeof billingStatusSchema>

const priceSchema = z.object({ amount: z.number(), currency: z.string() })

export type Price = z.infer<typeof priceSchema>

export const billingKeys = {
  status: () => ["billing", "status"] as const,
  price: () => ["billing", "price"] as const,
  invite: (code: string) => ["billing", "invite", code] as const,
}

export const billingStatusQueryOptions = () =>
  queryOptions({
    queryKey: billingKeys.status(),
    queryFn: async (): Promise<BillingStatus> =>
      billingStatusSchema.parse(await api.get("me/billing").json()),
  })

export const priceQueryOptions = () =>
  queryOptions({
    queryKey: billingKeys.price(),
    queryFn: async (): Promise<Price> => priceSchema.parse(await api.get("billing/price").json()),
    staleTime: 60 * 60 * 1000,
  })

const inviteSchema = z.object({ expiresAt: z.string() })

/** Whether a sign-up link still gives a month free (#256); fails with the reason when not. */
export const trialInviteQueryOptions = (code: string) =>
  queryOptions({
    queryKey: billingKeys.invite(code),
    queryFn: async () =>
      inviteSchema.parse(await api.get(`trial-invites/${encodeURIComponent(code)}`).json()),
    staleTime: Infinity,
  })

export type DemoState = "NONE" | "ACTIVE" | "CANCELLED" | "PAYMENT_FAILED"

export async function setDemoState(state: DemoState): Promise<void> {
  await api.put("me/billing/demo", { json: { state } })
}

const redirectSchema = z.object({ url: z.string().url() })

// BetterAuth Stripe plugin routes. Both answer with a Stripe-hosted page to send the browser to,
// so card data never touches our backend.
export async function startCheckout(returnTo: string, locale: string): Promise<string> {
  const body = await api
    .post("auth/subscription/upgrade", {
      json: {
        plan: "yearly",
        successUrl: returnTo,
        cancelUrl: returnTo,
        locale,
        disableRedirect: true,
      },
    })
    .json()
  return redirectSchema.parse(body).url
}

export async function openBillingPortal(returnTo: string, locale: string): Promise<string> {
  const body = await api
    .post("auth/subscription/billing-portal", {
      json: { returnUrl: returnTo, locale, disableRedirect: true },
    })
    .json()
  return redirectSchema.parse(body).url
}
