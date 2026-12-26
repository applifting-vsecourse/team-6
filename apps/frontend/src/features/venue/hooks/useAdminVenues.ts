import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

import { getErrorMessage } from "@/lib/errorMessage"

import {
  deleteVenuePhoto,
  runVenueAction,
  saveVenue,
  uploadVenuePhoto,
  venueDetailQueryOptions,
  venueOverviewQueryOptions,
  type VenuePayload,
} from "@/features/venue/api/adminVenueApi"
import { venueKeys } from "@/features/venue/api/venueKeys"

export const useVenueOverview = () => useQuery(venueOverviewQueryOptions())

// The form is filled in once: a refetch on focus must not matter, so none is made.
export const useVenueDetail = (id: string) =>
  useQuery({ ...venueDetailQueryOptions(id), refetchOnWindowFocus: false })

/** What the photo field holds: nothing new, a new picture, or a request to go back to the cup. */
export type PhotoChange = { kind: "keep" } | { kind: "remove" } | { kind: "new"; photo: Blob }

type SaveInput = { payload: VenuePayload; photo: PhotoChange }

/** The venue first, its photo second: a photo that fails is reported, but the venue stays saved. */
export function useSaveVenue(id: string | null) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ payload, photo }: SaveInput) => {
      const venue = await saveVenue(id, payload)
      try {
        if (photo.kind === "new") await uploadVenuePhoto(venue.id, photo.photo)
        if (photo.kind === "remove") await deleteVenuePhoto(venue.id)
        return { venue, photoError: null }
      } catch (error) {
        return { venue, photoError: getErrorMessage(error) }
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: venueKeys.all }),
  })
}

export function useVenueAction() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: runVenueAction,
    onSuccess: (_result, { action }) => toast.success(t(`venue.admin.done.${action}`)),
    onError: (error) => toast.error(getErrorMessage(error)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: venueKeys.all }),
  })
}
