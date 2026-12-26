import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { cn } from "@/lib/utils"

import { placeLine, type VenueLook } from "@/features/venue/lib/venueText"

import { VenuePhoto } from "./VenuePhoto"
import { VenuePill } from "./VenuePill"

type VenueSummaryProps = {
  venue: VenueLook
  /** The tip on the kvintet page draws a larger photo from `md`. */
  isLarge?: boolean
  /** Declined, or no longer a partner. */
  isFaded?: boolean
  /** Instead of the offer: where the vote stands. */
  children?: ReactNode
}

/** Photo, name, where it is and the offer: the same block on the card, in the chat and in the preview. */
export function VenueSummary({ venue, isLarge, isFaded, children }: VenueSummaryProps) {
  const { t } = useTranslation()

  return (
    <div className={cn("flex items-start gap-3 md:gap-4", isFaded && "opacity-45")}>
      <VenuePhoto
        photoUrl={venue.photoUrl}
        className={cn("size-16 rounded-[10px]", isLarge && "md:size-22 md:rounded-[13px]")}
      />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h3 className="text-h3 font-semibold wrap-anywhere text-foreground">{venue.name}</h3>
          <VenuePill tone="highlight">{t("venue.partner")}</VenuePill>
        </div>
        <p className="text-small wrap-anywhere text-muted-foreground">{placeLine(venue)}</p>
        {children ?? (
          <p className="rounded-md bg-ok-soft px-2.5 py-1.25 text-label font-medium wrap-anywhere text-ok">
            {t("venue.offerForGroup", { offer: venue.offer })}
          </p>
        )}
      </div>
    </div>
  )
}
