import { useEffect, useMemo, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Link, useNavigate } from "@tanstack/react-router"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

import { ROUTES } from "@/app/routes"
import { Button } from "@/components/ui/button"
import { Form } from "@/components/ui/form"
import { applyFieldErrors } from "@/lib/errorMessage"

import type { VenueDetail } from "@/features/venue/api/adminVenueApi"
import { venuePhotoUrl } from "@/features/venue/api/venueSchema"
import { useAddressPin } from "@/features/venue/hooks/useAddressPin"
import { useSaveVenue, type PhotoChange } from "@/features/venue/hooks/useAdminVenues"
import {
  createVenueFormSchema,
  toPayload,
  type VenueFormValues,
} from "@/features/venue/lib/venueForm"

import { EndPartnership } from "./EndPartnership"
import { VenueBasicsSection } from "./VenueBasicsSection"
import { VenueChipsField } from "./VenueChipsField"
import { VenueFormErrors } from "./VenueFormErrors"
import { VenueFormSection } from "./VenueFormSection"
import { VenueLocationSection } from "./VenueLocationSection"
import { VenueOfferSection } from "./VenueOfferSection"
import { VenuePartnershipSection } from "./VenuePartnershipSection"
import { VenuePhotoSection } from "./VenuePhotoSection"
import { VenuePreview } from "./VenuePreview"
import { VenueReport } from "./VenueReport"

type VenueFormProps = {
  /** The venue being edited; none when adding one. */
  venue?: VenueDetail
  initialValues: VenueFormValues
}

/** Add, edit or renew a partner venue (Figma G4, G4b, G4c), with the card kvintets get beside it. */
export function VenueForm({ venue, initialValues }: VenueFormProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const schema = useMemo(() => createVenueFormSchema(t), [t])
  const form = useForm<VenueFormValues>({
    resolver: zodResolver(schema),
    defaultValues: initialValues,
  })
  const pin = useAddressPin(form)
  const save = useSaveVenue(venue?.id ?? null)
  const [formError, setFormError] = useState<string | null>(null)
  const [photo, setPhoto] = useState<PhotoChange>({ kind: "keep" })
  const [pickedUrl, setPickedUrl] = useState<string | null>(null)

  useEffect(
    () => () => {
      if (pickedUrl) URL.revokeObjectURL(pickedUrl)
    },
    [pickedUrl],
  )
  const savedUrl = venue ? venuePhotoUrl(venue) : null
  const photoUrl = { keep: savedUrl, remove: null, new: pickedUrl }[photo.kind]

  const submit = form.handleSubmit((values) => {
    setFormError(null)
    save.mutate(
      { payload: toPayload(values), photo },
      {
        onSuccess: ({ venue: saved, photoError }) => {
          if (photoError) {
            // The venue is saved, so stay with it: only the photo has to be tried again.
            toast.error(t("venue.form.photoFailed", { reason: photoError }))
            if (!venue) void navigate({ to: ROUTES.adminVenue, params: { id: saved.id } })
            return
          }
          toast.success(t("venue.form.saved"))
          void navigate({ to: ROUTES.admin })
        },
        onError: (error) => setFormError(applyFieldErrors(error, form)),
      },
    )
  })

  const submitLabel = !venue
    ? t("venue.form.saveNew")
    : venue.status === "ENDED"
      ? t("venue.form.renew")
      : t("venue.form.saveChanges")

  return (
    <Form {...form}>
      <form
        noValidate
        className="grid items-start gap-6 lg:grid-cols-[minmax(0,19fr)_minmax(0,10fr)] lg:gap-10"
        onSubmit={(event) => {
          event.preventDefault()
          // Pressing Save right after typing the address: wait for its pin first.
          void pin.settled().then(() => submit())
        }}
      >
        <div className="flex min-w-0 flex-col gap-5">
          <VenueFormErrors formError={formError} />
          <VenueBasicsSection />
          <VenueLocationSection pin={pin} />
          <VenuePhotoSection
            photoUrl={photoUrl}
            onPick={(picked) => {
              setPhoto({ kind: "new", photo: picked })
              setPickedUrl(URL.createObjectURL(picked))
            }}
            onRemove={() => setPhoto({ kind: savedUrl ? "remove" : "keep" })}
          />
          <VenueOfferSection />
          <VenuePartnershipSection />
          <VenueFormSection title={t("venue.form.status")}>
            <VenueChipsField
              name="visibility"
              label={t("venue.form.afterSaving")}
              options={[
                { value: "active", label: t("venue.form.active") },
                { value: "paused", label: t("venue.form.paused") },
              ]}
            />
          </VenueFormSection>
          {venue && venue.status !== "ENDED" ? (
            <EndPartnership
              venueId={venue.id}
              venueName={venue.name}
            />
          ) : null}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              asChild
              variant="ghost"
            >
              <Link to={ROUTES.admin}>{t("venue.admin.cancel")}</Link>
            </Button>
            <Button
              type="submit"
              disabled={save.isPending}
            >
              {save.isPending ? t("common.saving") : submitLabel}
            </Button>
          </div>
        </div>
        <aside className="flex min-w-0 flex-col gap-5">
          {venue ? <VenueReport venue={venue} /> : null}
          <VenuePreview photoUrl={photoUrl} />
        </aside>
      </form>
    </Form>
  )
}
