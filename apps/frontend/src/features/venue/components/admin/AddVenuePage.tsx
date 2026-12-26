import { useTranslation } from "react-i18next"

import { EMPTY_VENUE } from "@/features/venue/lib/venueForm"

import { VenueForm } from "./VenueForm"
import { VenuePageLayout } from "./VenuePageLayout"

export function AddVenuePage() {
  const { t } = useTranslation()

  return (
    <VenuePageLayout
      title={t("venue.form.addTitle")}
      subtitle={t("venue.form.addSubtitle")}
    >
      <VenueForm initialValues={EMPTY_VENUE} />
    </VenuePageLayout>
  )
}
