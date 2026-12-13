import { keepPreviousData, queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"

import { feedKvintetSchema } from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { kvintetKeys } from "@/features/kvintet/api/kvintetKeys"

const previewSchema = z.object({
  // How many kvintets the feed would list for these answers.
  count: z.number(),
  // Nothing reached the match threshold, so the count is of every open kvintet.
  fallback: z.boolean(),
  // The best few of them; nothing about their members but the number and the shared times.
  items: z.array(
    feedKvintetSchema.pick({
      id: true,
      title: true,
      cover: true,
      capacity: true,
      memberCount: true,
      meetingFrequency: true,
      commonAvailability: true,
    }),
  ),
})

export type KvintetPreview = z.infer<typeof previewSchema>

/** What the components need of the query that loads the preview. */
export type PreviewState = {
  data?: KvintetPreview
  error: unknown
  isError: boolean
  refetch: () => unknown
}

/** The onboarding answers so far; the server takes a partial set. */
export type KvintetPreviewInput = {
  roles?: string[]
  teachTagIds?: string[]
  learnTagIds?: string[]
  interestTagIds?: string[]
  weekdays?: boolean
  weekends?: boolean
  mornings?: boolean
  afternoons?: boolean
  evenings?: boolean
  latitude?: number | null
  longitude?: number | null
  radiusKm?: number | null
  expectations?: string[]
  meetingFrequency?: "WEEKLY" | "BIWEEKLY" | "MONTHLY"
}

// A POST so that a location never ends up in a URL.
export const kvintetPreviewQueryOptions = (input: KvintetPreviewInput) =>
  queryOptions({
    queryKey: kvintetKeys.preview(input),
    queryFn: async ({ signal }) =>
      previewSchema.parse(await api.post("kvintets/preview", { json: input, signal }).json()),
    // The last count stays up while the next one loads.
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })
