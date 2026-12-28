import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import {
  placeQueryOptions,
  setTipHidden,
  suggestPlace,
  votePlace,
  whereToMeetQueryOptions,
  type Place,
} from "@/features/venue/api/placeApi"
import { venueKeys } from "@/features/venue/api/venueKeys"

export const useWhereToMeet = (kvintetId: string) => useQuery(whereToMeetQueryOptions(kvintetId))

export const usePlace = (placeId: number) => useQuery(placeQueryOptions(placeId))

/** Also refreshed after a failure: someone else may have suggested or hidden it first. */
export function useSuggestPlace(kvintetId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: suggestPlace,
    onSuccess: (place) => queryClient.setQueryData(venueKeys.place(place.id), place),
    onSettled: () => queryClient.invalidateQueries({ queryKey: venueKeys.whereToMeet(kvintetId) }),
  })
}

export function useSetTipHidden(kvintetId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: setTipHidden,
    onSettled: () => queryClient.invalidateQueries({ queryKey: venueKeys.whereToMeet(kvintetId) }),
  })
}

export function useVotePlace(placeId: number) {
  const queryClient = useQueryClient()
  const queryKey = venueKeys.place(placeId)
  return useMutation({
    mutationFn: (isWorking: boolean | null) => votePlace({ placeId, isWorking }),
    onMutate: () => queryClient.cancelQueries({ queryKey }),
    onSuccess: (place) => queryClient.setQueryData<Place>(queryKey, place),
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  })
}
