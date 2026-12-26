import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"

import { venueKeys } from "./venueKeys"
import { venueSchema } from "./venueSchema"

const numbersSchema = z.object({
  suggested: z.number(),
  chosen: z.number(),
  discountsShown: z.number(),
})

const partnerVenueSchema = venueSchema.extend({
  status: z.enum(["ACTIVE", "SCHEDULED", "PAUSED", "ENDED"]),
  monthlyFee: z.number().nullable(),
  // Calendar days, `YYYY-MM-DD`.
  partnerFrom: z.string().nullable(),
  partnerUntil: z.string().nullable(),
  contactName: z.string().nullable(),
  contactEmail: z.string().nullable(),
  contactPhone: z.string().nullable(),
  note: z.string().nullable(),
  paused: z.boolean(),
  endedAt: z.string().nullable(),
})

export type PartnerVenue = z.infer<typeof partnerVenueSchema>
export type VenueStatus = PartnerVenue["status"]

const venueRowSchema = partnerVenueSchema.extend({ numbers: numbersSchema })
export type VenueRowData = z.infer<typeof venueRowSchema>

export const venueOverviewSchema = z.object({
  venues: z.array(venueRowSchema),
  summary: z.object({
    active: z.number(),
    paused: z.number(),
    ended: z.number(),
    suggestedThisMonth: z.number(),
    kvintetsThisMonth: z.number(),
    chosenThisMonth: z.number(),
    monthlyIncome: z.number(),
  }),
})

export type VenueOverview = z.infer<typeof venueOverviewSchema>

const venueDetailSchema = partnerVenueSchema.extend({
  // `YYYY-MM`
  month: z.string(),
  monthNumbers: numbersSchema,
})

export type VenueDetail = z.infer<typeof venueDetailSchema>

/** What the form saves: everything the admin can change. */
export type VenuePayload = Omit<PartnerVenue, "id" | "photoVersion" | "status" | "endedAt">

export const venueOverviewQueryOptions = () =>
  queryOptions({
    queryKey: venueKeys.adminList(),
    queryFn: async () => venueOverviewSchema.parse(await api.get("admin/venues").json<unknown>()),
  })

export const venueDetailQueryOptions = (id: string) =>
  queryOptions({
    queryKey: venueKeys.adminDetail(id),
    queryFn: async () =>
      venueDetailSchema.parse(await api.get(`admin/venues/${id}`).json<unknown>()),
  })

export const saveVenue = async (id: string | null, json: VenuePayload) =>
  venueDetailSchema.parse(
    await (
      id ? api.put(`admin/venues/${id}`, { json }) : api.post("admin/venues", { json })
    ).json<unknown>(),
  )

export const uploadVenuePhoto = async (id: string, photo: Blob) => {
  const body = new FormData()
  body.append("photo", photo, "photo")
  await api.put(`admin/venues/${id}/photo`, { body })
}

export const deleteVenuePhoto = async (id: string) => {
  await api.delete(`admin/venues/${id}/photo`)
}

export type VenueAction = "pause" | "resume" | "end"

export const runVenueAction = async ({ id, action }: { id: string; action: VenueAction }) => {
  await api.post(`admin/venues/${id}/${action}`)
}
