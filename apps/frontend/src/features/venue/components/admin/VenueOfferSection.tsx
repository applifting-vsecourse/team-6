import { useFormContext, useWatch } from "react-hook-form"
import { useTranslation } from "react-i18next"

import { formatNumber } from "@/lib/date"

import { OFFER_MAX_LENGTH, type VenueFormValues } from "@/features/venue/lib/venueForm"

import { VenueFormSection } from "./VenueFormSection"
import { VenueTextField } from "./VenueTextField"

export function VenueOfferSection() {
  const { t } = useTranslation()
  const { control } = useFormContext<VenueFormValues>()
  const offer = useWatch({ control, name: "offer" })

  return (
    <VenueFormSection
      title={t("venue.form.offerTitle")}
      description={t("venue.form.offerDescription")}
    >
      <VenueTextField
        name="offer"
        label={t("venue.form.offer")}
        placeholder={t("venue.form.offerPlaceholder")}
        hint={t("venue.form.offerHint", {
          max: formatNumber(OFFER_MAX_LENGTH),
          length: formatNumber(offer.length),
        })}
      />
      <VenueTextField
        name="conditions"
        label={t("venue.form.conditions")}
      />
      <div className="flex flex-col gap-0.5 rounded-[10px] bg-highlight-soft px-3.5 py-3">
        <p className="text-label font-medium text-highlight">{t("venue.form.claimTitle")}</p>
        <p className="text-small text-foreground">{t("venue.form.claimText")}</p>
      </div>
    </VenueFormSection>
  )
}
