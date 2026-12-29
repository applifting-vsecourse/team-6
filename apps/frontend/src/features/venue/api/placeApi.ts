import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"

import { venueKeys } from "./venueKeys"
import { venueSchema } from "./venueSchema"

const CARD_POLL_INTERVAL_MS = 10_000
const VOTING_POLL_INTERVAL_MS = 5_000
// A decided card only changes when the meeting day begins or ends.
const DECIDED_POLL_INTERVAL_MS = 60_000

export const placeSchema = z.object({
  id: z.number(),
  status: z.enum(["VOTING", "AGREED", "DECLINED", "REPLACED", "PARTNER_ENDED"]),
  startsAt: z.string(),
  createdAt: z.string(),
  venue: venueSchema,
  suggestedBy: z.object({ name: z.string(), isMe: z.boolean() }).nullable(),
  worksCount: z.number(),
  elsewhereCount: z.number(),
  myVote: z.boolean().nullable(),
  canVote: z.boolean(),
  isDiscountOpen: z.boolean(),
  memberCount: z.number(),
  votesNeeded: z.number(),
})

export type Place = z.infer<typeof placeSchema>

export const whereToMeetSchema = z.object({
  meeting: z.object({ startsAt: z.string(), isFirst: z.boolean() }).nullable(),
  venue: venueSchema.nullable(),
  hidden: z.object({ name: z.string().nullable() }).nullable(),
  place: placeSchema.nullable(),
  // Whose missing place on the map stands between the kvintet and a tip.
  missingLocation: z.enum(["me", "others"]).nullable(),
})

export type WhereToMeet = z.infer<typeof whereToMeetSchema>

export const whereToMeetQueryOptions = (kvintetId: string) =>
  queryOptions({
    queryKey: venueKeys.whereToMeet(kvintetId),
    queryFn: async () =>
      whereToMeetSchema.parse(await api.get("kvintets/mine/venue").json<unknown>()),
    refetchInterval: CARD_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
  })

export const placeQueryOptions = (placeId: number) =>
  queryOptions({
    queryKey: venueKeys.place(placeId),
    queryFn: async () =>
      placeSchema.parse(await api.get(`kvintets/mine/places/${placeId}`).json<unknown>()),
    refetchInterval: ({ state }) =>
      state.data?.status === "VOTING" ? VOTING_POLL_INTERVAL_MS : DECIDED_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
  })

export const suggestPlace = async (venueId: string) =>
  placeSchema.parse(await api.post("kvintets/mine/places", { json: { venueId } }).json<unknown>())

export const votePlace = async ({
  placeId,
  isWorking,
}: {
  placeId: number
  /** Null takes the vote back. */
  isWorking: boolean | null
}) =>
  placeSchema.parse(
    await api
      .put(`kvintets/mine/places/${placeId}/vote`, { json: { works: isWorking } })
      .json<unknown>(),
  )

export const setTipHidden = async (isHidden: boolean) => {
  await api.put("kvintets/mine/venue/hidden", { json: { hidden: isHidden } })
}

/** Counts the discount for the venue; the server ignores a repeat. */
export const markDiscountShown = async (placeId: number) => {
  await api.post(`kvintets/mine/places/${placeId}/discount-shown`)
}
