import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"

const adminStatsSchema = z.object({
  users: z.object({
    registered: z.number(),
    registeredThisWeek: z.number(),
    onboarded: z.number(),
    activeToday: z.number(),
    inKvintet: z.number(),
    inActiveKvintet: z.number(),
  }),
  subscriptions: z.object({
    paying: z.number(),
    payingThisWeek: z.number(),
    freeMonth: z.number(),
    freeMonthThisWeek: z.number(),
    students: z.number(),
    paymentFailed: z.number(),
  }),
  kvintetsTotal: z.number(),
  kvintets: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      category: z.string().nullable(),
      status: z.enum(["FORMING", "ACTIVE"]),
      members: z.number(),
      votingOpen: z.boolean(),
      createdAt: z.string(),
    }),
  ),
})

export type AdminStats = z.infer<typeof adminStatsSchema>
export type AdminKvintet = AdminStats["kvintets"][number]

export const adminStatsQueryOptions = () =>
  queryOptions({
    queryKey: ["admin", "stats"] as const,
    queryFn: async () => adminStatsSchema.parse(await api.get("admin/stats").json()),
  })
