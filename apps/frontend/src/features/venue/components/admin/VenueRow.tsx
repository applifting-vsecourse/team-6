import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Button } from "@/components/ui/button"
import { formatCalendarDate, formatNumber } from "@/lib/date"
import { cn } from "@/lib/utils"

import type { VenueRowData, VenueStatus } from "@/features/venue/api/adminVenueApi"
import { venuePhotoUrl } from "@/features/venue/api/venueSchema"
import { VenuePhoto } from "@/features/venue/components/VenuePhoto"
import { VenuePill } from "@/features/venue/components/VenuePill"
import { parseDay } from "@/features/venue/lib/day"
import { splitAddress } from "@/features/venue/lib/venueText"

export const VENUE_GRID =
  "lg:grid lg:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,2fr)_5.5rem_4.5rem_6rem_11rem] lg:items-center lg:gap-4"

const TONES = {
  ACTIVE: "ok",
  SCHEDULED: "highlight",
  PAUSED: "muted",
  ENDED: "muted",
} as const satisfies Record<VenueStatus, string>

type VenueRowProps = {
  venue: VenueRowData
  isBusy: boolean
  onPause: () => void
  onResume: () => void
}

/** A row from `lg`, a small card below it. */
export function VenueRow({ venue, isBusy, onPause, onResume }: VenueRowProps) {
  const { t } = useTranslation()
  const { status, numbers } = venue
  const { street, area } = splitAddress(venue.address)
  const isEnded = status === "ENDED"
  const isFaded = isEnded || status === "PAUSED"
  const fade = isFaded && "opacity-55"
  const endDay = venue.endedAt ?? (venue.partnerUntil && parseDay(venue.partnerUntil))
  const count = "text-compact font-semibold"

  return (
    <li className={cn("flex flex-col gap-3 px-4 py-3.5 md:px-5", VENUE_GRID)}>
      <div className={cn("flex min-w-0 items-center gap-2.5", fade)}>
        <VenuePhoto
          photoUrl={venuePhotoUrl(venue)}
          className="size-10 rounded-sm"
        />
        <div className="min-w-0">
          <p className="truncate text-compact font-medium">{venue.name}</p>
          <p className="truncate text-small text-muted-foreground">
            {isEnded && endDay
              ? t("venue.admin.endedOn", { date: formatCalendarDate(endDay) })
              : street}
          </p>
        </div>
      </div>
      <p className={cn("truncate text-compact text-muted-foreground max-lg:hidden", fade)}>
        {area}
      </p>
      <p className={cn("text-compact wrap-anywhere", fade)}>{venue.offer}</p>
      <dl className={cn("flex gap-6 lg:contents", fade)}>
        <div className={cn("flex items-baseline gap-1.5", fade && "lg:opacity-55")}>
          <dt className="text-small text-muted-foreground lg:sr-only">
            {t("venue.admin.columns.suggested")}
          </dt>
          <dd className={count}>{formatNumber(numbers.suggested)}</dd>
        </div>
        <div className={cn("flex items-baseline gap-1.5", fade && "lg:opacity-55")}>
          <dt className="text-small text-muted-foreground lg:sr-only">
            {t("venue.admin.columns.chosen")}
          </dt>
          <dd className={count}>{formatNumber(numbers.chosen)}</dd>
        </div>
      </dl>
      <div>
        <VenuePill tone={TONES[status]}>{t(`venue.admin.status.${status}`)}</VenuePill>
      </div>
      <div className="flex gap-2 lg:justify-end lg:gap-0">
        <Button
          asChild
          variant="ghost"
          className="max-lg:border max-lg:border-input"
        >
          <Link
            to={ROUTES.adminVenue}
            params={{ id: venue.id }}
            aria-label={t(isEnded ? "venue.admin.renewNamed" : "venue.admin.editNamed", {
              name: venue.name,
            })}
          >
            {isEnded ? t("venue.admin.renew") : t("common.edit")}
          </Link>
        </Button>
        {isEnded ? null : (
          <Button
            variant="ghost"
            disabled={isBusy}
            onClick={venue.paused ? onResume : onPause}
            aria-label={t(venue.paused ? "venue.admin.resumeNamed" : "venue.admin.pauseNamed", {
              name: venue.name,
            })}
          >
            {venue.paused ? t("venue.admin.resume") : t("venue.admin.pause")}
          </Button>
        )}
      </div>
    </li>
  )
}
