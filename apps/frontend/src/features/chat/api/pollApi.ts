import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"

import { chatKeys } from "./chatKeys"

// Mirror the backend DTO; the server stays the authority.
export const POLL_MIN_OPTIONS = 2
export const POLL_MAX_OPTIONS = 5
/** Prefix of the SYSTEM line the backend posts when a poll closes; the rest is the chosen date (ISO). */
export const POLL_CLOSED_PREFIX = "poll_closed:"
const POLL_INTERVAL_MS = 5_000

export const pollSchema = z.object({
  id: z.number(),
  status: z.enum(["OPEN", "CLOSED"]),
  createdBy: z.string().nullable(),
  // The caller may close it: the creator; anyone once the creator has left or from the date below.
  canClose: z.boolean(),
  anyoneCanCloseAt: z.string(),
  chosenStartsAt: z.string().nullable(),
  options: z.array(
    z.object({
      id: z.number(),
      startsAt: z.string(),
      voterIds: z.array(z.string()),
      mine: z.boolean(),
    }),
  ),
  memberCount: z.number(),
  votedCount: z.number(),
})

export type Poll = z.infer<typeof pollSchema>

const fetchPoll = async (pollId: number) =>
  pollSchema.parse(await api.get(`kvintets/mine/polls/${pollId}`).json<unknown>())

export const createPoll = async (options: string[]) =>
  pollSchema.parse(await api.post("kvintets/mine/polls", { json: { options } }).json<unknown>())

export const votePoll = async ({ pollId, optionIds }: { pollId: number; optionIds: number[] }) =>
  pollSchema.parse(
    await api.put(`kvintets/mine/polls/${pollId}/votes`, { json: { optionIds } }).json<unknown>(),
  )

/** On a tie `optionId` is the date the closer picked; the server only accepts a leading one. */
export const closePoll = async ({ pollId, optionId }: { pollId: number; optionId: number }) =>
  pollSchema.parse(
    await api.post(`kvintets/mine/polls/${pollId}/close`, { json: { optionId } }).json<unknown>(),
  )

/** Polled with the chat while the poll is open; a closed poll never changes again. */
export const pollQueryOptions = (pollId: number) =>
  queryOptions({
    queryKey: chatKeys.poll(pollId),
    queryFn: () => fetchPoll(pollId),
    refetchInterval: (query) => (query.state.data?.status === "CLOSED" ? false : POLL_INTERVAL_MS),
    refetchIntervalInBackground: false,
  })
