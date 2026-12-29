import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"

const trialInviteSchema = z.object({
  id: z.string(),
  code: z.string(),
  expiresAt: z.string(),
  createdAt: z.string(),
  signUps: z.number(),
})

export type TrialInvite = z.infer<typeof trialInviteSchema>

export const trialInviteKeys = {
  list: () => ["admin", "trialInvites"] as const,
}

export const trialInvitesQueryOptions = () =>
  queryOptions({
    queryKey: trialInviteKeys.list(),
    queryFn: async (): Promise<TrialInvite[]> =>
      z.array(trialInviteSchema).parse(await api.get("admin/trial-invites").json()),
  })

export async function createTrialInvite(expiresAt: Date): Promise<TrialInvite> {
  return trialInviteSchema.parse(
    await api.post("admin/trial-invites", { json: { expiresAt } }).json(),
  )
}

export async function expireTrialInvite(id: string): Promise<void> {
  await api.post(`admin/trial-invites/${encodeURIComponent(id)}/expire`)
}

/** The link the team hands out: sign-up with the code. */
export const trialInviteLink = (code: string) =>
  `${window.location.origin}/signup?invite=${encodeURIComponent(code)}`
