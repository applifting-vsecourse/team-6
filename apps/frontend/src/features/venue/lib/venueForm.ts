import type { TFunction } from "i18next"
import { z } from "zod"

import type { PartnerVenue, VenuePayload } from "@/features/venue/api/adminVenueApi"
import { VENUE_TYPES } from "@/features/venue/api/venueSchema"
import { toDay } from "@/features/venue/lib/day"
import { featurePoints, MAX_FEATURES } from "@/features/venue/lib/venueText"

export const OFFER_MAX_LENGTH = 40
const WEBSITE = /^(https?:\/\/)?[^\s:/]+\.[^\s:/]+(\/\S*)?$/i
const MAX_FEE = 1_000_000

/** "1 500" (also with the no-break space a browser or a sheet puts in) is 1500. */
const parseFee = (fee: string) => fee.replace(/\s/g, "")

export const createVenueFormSchema = (t: TFunction) => {
  const text = (max: number) => z.string().trim().max(max, t("venue.form.errors.tooLong", { max }))

  return z
    .object({
      name: text(80).min(1, t("venue.form.errors.name")),
      type: z.enum(VENUE_TYPES),
      features: text(160).refine(
        (value) => featurePoints(value).length <= MAX_FEATURES,
        t("venue.form.errors.features"),
      ),
      openingHours: text(120),
      website: text(200).refine(
        (value) => value === "" || WEBSITE.test(value),
        t("venue.form.errors.website"),
      ),
      address: text(200).min(1, t("venue.form.errors.address")),
      latitude: z.number().nullable(),
      longitude: z.number().nullable(),
      nearestStop: text(80),
      offer: text(OFFER_MAX_LENGTH).min(1, t("venue.form.errors.offer")),
      conditions: text(200),
      monthlyFee: z
        .string()
        .refine(
          (value) => /^\d*$/.test(parseFee(value)) && Number(parseFee(value)) <= MAX_FEE,
          t("venue.form.errors.monthlyFee"),
        ),
      partnerFrom: z.string(),
      partnerUntil: z
        .string()
        .refine((value) => !value || value >= toDay(new Date()), t("venue.form.errors.untilPast")),
      contactName: text(80),
      contactEmail: text(200).refine(
        (value) => value === "" || z.string().email().safeParse(value).success,
        t("validation.isEmail"),
      ),
      contactPhone: text(40),
      note: text(1000),
      visibility: z.enum(["active", "paused"]),
    })
    .superRefine(({ address, latitude, partnerFrom, partnerUntil }, context) => {
      if (address && latitude === null) {
        context.addIssue({
          code: "custom",
          path: ["address"],
          message: t("venue.form.errors.addressNotFound"),
        })
      }
      if (partnerFrom && partnerUntil && partnerUntil < partnerFrom) {
        context.addIssue({
          code: "custom",
          path: ["partnerUntil"],
          message: t("validation.untilBeforeFrom"),
        })
      }
    })
}

export type VenueFormValues = z.infer<ReturnType<typeof createVenueFormSchema>>

export const EMPTY_VENUE: VenueFormValues = {
  name: "",
  type: "CAFE",
  features: "",
  openingHours: "",
  website: "",
  address: "",
  latitude: null,
  longitude: null,
  nearestStop: "",
  offer: "",
  conditions: "",
  monthlyFee: "",
  partnerFrom: "",
  partnerUntil: "",
  contactName: "",
  contactEmail: "",
  contactPhone: "",
  note: "",
  visibility: "active",
}

export const toFormValues = (venue: PartnerVenue): VenueFormValues => ({
  name: venue.name,
  type: venue.type,
  features: venue.features ?? "",
  openingHours: venue.openingHours ?? "",
  website: venue.website ?? "",
  address: venue.address,
  latitude: venue.latitude,
  longitude: venue.longitude,
  nearestStop: venue.nearestStop ?? "",
  offer: venue.offer,
  conditions: venue.conditions ?? "",
  monthlyFee: venue.monthlyFee === null ? "" : String(venue.monthlyFee),
  partnerFrom: venue.partnerFrom ?? "",
  // An ended venue is saved to renew it: a last day that has passed would end it again.
  partnerUntil:
    venue.partnerUntil && venue.partnerUntil >= toDay(new Date()) ? venue.partnerUntil : "",
  contactName: venue.contactName ?? "",
  contactEmail: venue.contactEmail ?? "",
  contactPhone: venue.contactPhone ?? "",
  note: venue.note ?? "",
  visibility: venue.paused ? "paused" : "active",
})

const orNull = (value: string) => value.trim() || null

export const toPayload = ({
  visibility,
  latitude,
  longitude,
  ...values
}: VenueFormValues): VenuePayload => ({
  name: values.name,
  type: values.type,
  features: orNull(values.features),
  openingHours: orNull(values.openingHours),
  website: orNull(values.website),
  address: values.address,
  // The schema lets no address through without a pin.
  latitude: latitude ?? 0,
  longitude: longitude ?? 0,
  nearestStop: orNull(values.nearestStop),
  offer: values.offer,
  conditions: orNull(values.conditions),
  monthlyFee: parseFee(values.monthlyFee) ? Number(parseFee(values.monthlyFee)) : null,
  partnerFrom: orNull(values.partnerFrom),
  partnerUntil: orNull(values.partnerUntil),
  contactName: orNull(values.contactName),
  contactEmail: orNull(values.contactEmail),
  contactPhone: orNull(values.contactPhone),
  note: orNull(values.note),
  paused: visibility === "paused",
})
