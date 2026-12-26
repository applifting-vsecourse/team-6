import { useFormContext, useWatch } from "react-hook-form"
import { useTranslation } from "react-i18next"

import { formatNumber } from "@/lib/date"

import type { AddressPin } from "@/features/venue/hooks/useAddressPin"
import type { VenueFormValues } from "@/features/venue/lib/venueForm"

import { VenueFormSection } from "./VenueFormSection"
import { VenuePinMap } from "./VenuePinMap"
import { VenueTextField } from "./VenueTextField"

const degrees = (value: number) =>
  formatNumber(value, { minimumFractionDigits: 4, maximumFractionDigits: 4 })

export function VenueLocationSection({ pin }: { pin: AddressPin }) {
  const { t } = useTranslation()
  const { control } = useFormContext<VenueFormValues>()
  const [latitude, longitude] = useWatch({ control, name: ["latitude", "longitude"] })
  const hasPin = latitude !== null && longitude !== null
  const hint = {
    idle: hasPin ? undefined : t("venue.form.addressHint"),
    searching: t("venue.form.addressSearching"),
    found: t("venue.form.addressFound"),
    // Without any pin the field's own error says so.
    notFound: hasPin ? t("venue.form.errors.addressNotFound") : undefined,
  }[pin.state]

  return (
    <VenueFormSection
      title={t("venue.form.location")}
      description={t("venue.form.locationHint")}
    >
      <VenueTextField
        name="address"
        label={t("venue.form.address")}
        placeholder={t("venue.form.addressPlaceholder")}
        hint={hint}
        onBlur={pin.lookUp}
      />
      <div className="flex flex-col gap-1.5">
        <VenuePinMap
          latitude={latitude}
          longitude={longitude}
          label={t("venue.form.map")}
          onMove={pin.movePin}
        />
        <p className="font-mono text-meta tracking-meta text-muted-foreground uppercase">
          {hasPin
            ? t("venue.form.pin", { position: `${degrees(latitude)} · ${degrees(longitude)}` })
            : t("venue.form.noPin")}
        </p>
      </div>
      <VenueTextField
        name="nearestStop"
        label={t("venue.form.nearestStop")}
        placeholder={t("venue.form.nearestStopPlaceholder")}
        hint={t("venue.form.nearestStopHint")}
      />
    </VenueFormSection>
  )
}
