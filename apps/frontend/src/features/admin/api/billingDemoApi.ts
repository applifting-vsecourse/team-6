import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"

const demoAccountSchema = z.object({ id: z.string(), email: z.string() })

export type DemoAccount = z.infer<typeof demoAccountSchema>

export const demoAccountsQueryOptions = () =>
  queryOptions({
    queryKey: ["admin", "billingDemo"] as const,
    queryFn: async (): Promise<DemoAccount[]> =>
      z.array(demoAccountSchema).parse(await api.get("admin/billing-demo").json()),
  })

export async function enableBillingDemo(email: string): Promise<void> {
  await api.post("admin/billing-demo", { json: { email } })
}

export async function disableBillingDemo(userId: string): Promise<void> {
  await api.delete(`admin/billing-demo/${encodeURIComponent(userId)}`)
}
