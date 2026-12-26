import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"

import { venuePhotoUrl, type Venue } from "@/features/venue/api/venueSchema"
import { featurePoints, mapsUrl, websiteUrl } from "@/features/venue/lib/venueText"

import { VenuePhoto } from "./VenuePhoto"
import { VenuePill } from "./VenuePill"

type VenueDetailsDialogProps = {
  venue: Venue
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  /** Left out once the venue is in the chat. */
  onSuggest?: () => void
  isSuggesting?: boolean
}

/** Everything a member may know about a partner venue (Figma V3, V3m). */
export function VenueDetailsDialog({
  venue,
  isOpen,
  onOpenChange,
  onSuggest,
  isSuggesting,
}: VenueDetailsDialogProps) {
  const { t } = useTranslation()
  const points = [
    ...(venue.openingHours ? [t("venue.dialog.open", { hours: venue.openingHours })] : []),
    ...featurePoints(venue.features),
  ]

  return (
    <Dialog
      open={isOpen}
      onOpenChange={onOpenChange}
    >
      <DialogContent
        isBottomSheet
        showCloseButton={false}
        className="sm:max-w-135 sm:gap-6 sm:p-0 sm:pb-6"
      >
        <VenuePhoto
          photoUrl={venuePhotoUrl(venue)}
          className="h-32.5 w-full max-sm:rounded-lg sm:h-45"
        />
        <div className="flex min-w-0 flex-col gap-4 sm:px-6">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <DialogTitle className="text-h2 font-semibold wrap-anywhere text-foreground">
                {venue.name}
              </DialogTitle>
              <VenuePill tone="highlight">{t("venue.partner")}</VenuePill>
            </div>
            <DialogDescription className="text-compact wrap-anywhere text-muted-foreground">
              {[venue.address, venue.nearestStop].filter(Boolean).join(" · ")}
            </DialogDescription>
          </div>
          {points.length > 0 ? (
            <ul className="flex list-inside list-disc flex-col gap-1 text-compact text-foreground">
              {points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          ) : null}
          {venue.website ? (
            <a
              href={websiteUrl(venue.website)}
              target="_blank"
              rel="noreferrer"
              className="self-start text-compact wrap-anywhere text-highlight underline underline-offset-4"
            >
              {venue.website}
            </a>
          ) : null}
          <div className="flex flex-col gap-0.5 rounded-lg bg-ok-soft px-3.5 py-3">
            <p className="text-compact font-medium text-ok">
              {t("venue.offerForGroup", { offer: venue.offer })}
            </p>
            <p className="text-small text-foreground">
              {[t("venue.dialog.howToUse"), venue.conditions].filter(Boolean).join(" ")}
            </p>
          </div>
          <p className="text-small text-muted-foreground">
            {t("venue.dialog.why", { name: venue.name })}
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <Button
              asChild
              variant="outline"
            >
              <a
                href={mapsUrl(venue)}
                target="_blank"
                rel="noreferrer"
              >
                {t("venue.openInMaps")}
              </a>
            </Button>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                variant="ghost"
                onClick={() => onOpenChange(false)}
              >
                {t("common.close")}
              </Button>
              {onSuggest ? (
                <Button
                  onClick={onSuggest}
                  disabled={isSuggesting}
                >
                  {t("venue.suggest")}
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
