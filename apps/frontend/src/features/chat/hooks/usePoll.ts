import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { chatKeys } from "@/features/chat/api/chatKeys"
import {
  closePoll,
  createPoll,
  pollQueryOptions,
  votePoll,
  type Poll,
} from "@/features/chat/api/pollApi"

export const usePoll = (pollId: number) => useQuery(pollQueryOptions(pollId))

/** A new poll is a chat message: refresh the chat so it shows up (and the cursor stays right). */
export function useCreatePoll(kvintetId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createPoll,
    onSuccess: async (poll) => {
      queryClient.setQueryData(chatKeys.poll(poll.id), poll)
      await queryClient.invalidateQueries({ queryKey: chatKeys.messages(kvintetId) })
    },
  })
}

/** Ticks show at once; a failed request puts the previous state back. */
export function useVotePoll(pollId: number, kvintetId: string, currentUserId: string | undefined) {
  const queryClient = useQueryClient()
  const key = chatKeys.poll(pollId)

  return useMutation({
    mutationFn: (optionIds: number[]) => votePoll({ pollId, optionIds }),
    onMutate: async (optionIds) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<Poll>(key)
      if (previous && currentUserId) {
        const ticked = new Set(optionIds)
        const options = previous.options.map((option) => ({
          ...option,
          mine: ticked.has(option.id),
          voterIds: ticked.has(option.id)
            ? [...new Set([...option.voterIds, currentUserId])]
            : option.voterIds.filter((id) => id !== currentUserId),
        }))
        const hasVoted = previous.options.some((option) => option.mine)
        queryClient.setQueryData<Poll>(key, {
          ...previous,
          options,
          votedCount: previous.votedCount + (ticked.size > 0 ? 1 : 0) - (hasVoted ? 1 : 0),
        })
      }
      return { previous }
    },
    onError: (_error, _optionIds, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous)
    },
    onSuccess: async (poll) => {
      queryClient.setQueryData(key, poll)
      // A poll that closed with the last vote adds a SYSTEM line to the chat.
      if (poll.status === "CLOSED") {
        await queryClient.invalidateQueries({ queryKey: chatKeys.messages(kvintetId) })
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  })
}

export function useClosePoll(pollId: number, kvintetId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (optionId: number) => closePoll({ pollId, optionId }),
    onSuccess: async (poll) => {
      queryClient.setQueryData(chatKeys.poll(pollId), poll)
      await queryClient.invalidateQueries({ queryKey: chatKeys.messages(kvintetId) })
    },
  })
}
