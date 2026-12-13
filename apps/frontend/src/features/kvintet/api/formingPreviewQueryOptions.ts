import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"

import { kvintetKeys } from "@/features/kvintet/api/kvintetKeys"

// What a signed-out visitor may see of a forming kvintet: a role per member, never a name or tag.
const formingPreviewItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  categories: z.array(z.string()),
  cover: z.string(),
  capacity: z.number(),
  memberCount: z.number(),
  meetingFrequency: z.enum(["WEEKLY", "BIWEEKLY", "MONTHLY"]).nullable(),
  commonAvailability: z.object({
    weekdays: z.boolean(),
    weekends: z.boolean(),
    mornings: z.boolean(),
    afternoons: z.boolean(),
    evenings: z.boolean(),
  }),
  members: z.array(z.object({ position: z.string().nullable() })),
})

export type FormingPreviewItem = z.infer<typeof formingPreviewItemSchema>

const formingPreviewSchema = z.object({ items: z.array(formingPreviewItemSchema) })

/** The landing page's "Forming right now" strip: public, so it works without a session. */
export const formingPreviewQueryOptions = () =>
  queryOptions({
    queryKey: kvintetKeys.formingPreview(),
    queryFn: async () =>
      formingPreviewSchema.parse(await api.get("kvintets/forming-preview").json()),
    // The server caches it for a minute; a visitor has no use for fresher.
    staleTime: 60_000,
  })
