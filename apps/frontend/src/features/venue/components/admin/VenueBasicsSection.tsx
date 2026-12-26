import { useTranslation } from "react-i18next"

import { VENUE_TYPES } from "@/features/venue/api/venueSchema"

import { VenueChipsField } from "./VenueChipsField"
import { VenueFormSection } from "./VenueFormSection"
import { VenueTextField } from "./VenueTextField"

export function VenueBasicsSection() {
  const { t } = useTranslation()

  return (
    <VenueFormSection
      title={t("venue.form.venue")}
      description={t("venue.form.venueHint")}
    >
      <VenueTextField
        name="name"
        label={t("venue.form.name")}
        placeholder={t("venue.form.namePlaceholder")}
      />
      <VenueChipsField
        name="type"
        label={t("venue.form.type")}
        options={VENUE_TYPES.map((value) => ({ value, label: t(`venue.types.${value}`) }))}
      />
      <VenueTextField
        name="features"
        label={t("venue.form.features")}
        placeholder={t("venue.form.featuresPlaceholder")}
        hint={t("venue.form.featuresHint")}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <VenueTextField
          name="openingHours"
          label={t("venue.form.openingHours")}
          placeholder={t("venue.form.openingHoursPlaceholder")}
        />
        <VenueTextField
          name="website"
          label={t("venue.form.website")}
          inputMode="url"
        />
      </div>
    </VenueFormSection>
  )
}
