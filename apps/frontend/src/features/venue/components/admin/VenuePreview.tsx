import { useState } from "react"
import { useFormContext, useWatch } from "react-hook-form"
import { useTranslation } from "react-i18next"

import { formatPollOption } from "@/lib/date"

import { VenueTip } from "@/features/venue/components/VenueTip"
import type { VenueFormValues } from "@/features/venue/lib/venueForm"

/** The next Thursday at 18:00: any plausible date for the sample card. */
const sampleDate = () => {
  const date = new Date()
  date.setDate(date.getDate() + ((4 - date.getDay() + 7) % 7 || 7))
  date.setHours(18, 0, 0, 0)
  return date
}

/** The tip as kvintets will see it, following the form as it is typed. */
export function VenuePreview({ photoUrl }: { photoUrl: string | null }) {
  const { t } = useTranslation()
  const { control } = useFormContext<VenueFormValues>()
  const [date] = useState(sampleDate)
  const [name, address, nearestStop, offer] = useWatch({
    control,
    name: ["name", "address", "nearestStop", "offer"],
  })

  return (
    <div className="flex flex-col gap-2">
      <h2 className="font-mono text-meta tracking-meta text-muted-foreground uppercase">
        {t("venue.form.preview")}
      </h2>
      {/* A picture of the card: nothing in it can be pressed or tabbed to. */}
      <div inert>
        <VenueTip
          isCompact
          venue={{
            name: name || t("venue.form.previewName"),
            address: address || t("venue.form.previewAddress"),
            nearestStop,
            offer: offer || t("venue.form.previewOffer"),
            photoUrl,
          }}
          date={t("venue.firstMeeting", { date: formatPollOption(date) })}
        />
      </div>
      <div className="flex flex-col gap-0.5 px-4 pt-2">
        <p className="text-label font-medium">{t("venue.form.neverSeeTitle")}</p>
        <p className="text-small text-muted-foreground">{t("venue.form.neverSee")}</p>
      </div>
    </div>
  )
}
