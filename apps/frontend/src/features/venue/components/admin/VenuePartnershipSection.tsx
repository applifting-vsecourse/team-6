import { useTranslation } from "react-i18next"

import { VenuePill } from "@/features/venue/components/VenuePill"

import { VenueDayField } from "./VenueDayField"
import { VenueFormSection } from "./VenueFormSection"
import { VenueTextField } from "./VenueTextField"

export function VenuePartnershipSection() {
  const { t } = useTranslation()

  return (
    <VenueFormSection
      title={t("venue.form.partnership")}
      description={t("venue.form.partnershipHint")}
      badge={<VenuePill tone="muted">{t("venue.form.adminsOnly")}</VenuePill>}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <VenueTextField
          name="monthlyFee"
          label={t("venue.form.monthlyFee")}
          inputMode="numeric"
        />
        <VenueDayField
          name="partnerFrom"
          label={t("venue.form.partnerFrom")}
        />
        <VenueDayField
          name="partnerUntil"
          label={t("venue.form.partnerUntil")}
          hint={t("venue.form.partnerUntilHint")}
          isPastDisabled
        />
        <VenueTextField
          name="contactName"
          label={t("venue.form.contactName")}
          autoComplete="off"
        />
        <VenueTextField
          name="contactEmail"
          type="email"
          label={t("venue.form.contactEmail")}
          hint={t("venue.form.contactEmailHint")}
          autoComplete="off"
        />
        <VenueTextField
          name="contactPhone"
          type="tel"
          label={t("venue.form.contactPhone")}
          autoComplete="off"
        />
      </div>
      <VenueTextField
        name="note"
        label={t("venue.form.note")}
      />
    </VenueFormSection>
  )
}
