import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"

// Reference data belongs to no feature: the onboarding, the feed and the start dialog all read it,
// through this one query and one cache entry.

const referenceTagSchema = z.object({
  id: z.string(),
  slug: z.string(),
  /** Slugs of the categories the tag belongs to. */
  categories: z.array(z.string()),
})

export type ReferenceTag = z.infer<typeof referenceTagSchema>

const referenceSchema = z.object({
  categories: z.array(z.object({ slug: z.string() })),
  cities: z.array(z.object({ id: z.string(), name: z.string(), lat: z.number(), lng: z.number() })),
  tags: z.array(referenceTagSchema),
})

export const referenceQueryOptions = () =>
  queryOptions({
    queryKey: ["reference"] as const,
    queryFn: async () => referenceSchema.parse(await api.get("reference").json()),
    // Reference data changes with a deploy, not while someone is on the page.
    staleTime: 5 * 60_000,
  })
