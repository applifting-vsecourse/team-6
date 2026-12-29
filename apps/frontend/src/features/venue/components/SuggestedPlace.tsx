import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Button } from "@/components/ui/button"
import { formatNumber, formatRelative } from "@/lib/date"

import type { Place } from "@/features/venue/api/placeApi"
import { venuePhotoUrl } from "@/features/venue/api/venueSchema"
import { mapsUrl } from "@/features/venue/lib/venueText"

import { VenuePill } from "./VenuePill"
import { VenueSummary } from "./VenueSummary"
import { WhereToMeetCard } from "./WhereToMeetCard"

type SuggestedPlaceProps = { place: Place; date: string; onDetails: () => void }

/** States B and C on the kvintet page: in the chat, and agreed. */
export function SuggestedPlace({ place, date, onDetails }: SuggestedPlaceProps) {
  const { t } = useTranslation()
  const venue = { ...place.venue, photoUrl: venuePhotoUrl(place.venue) }
  const votes = { count: formatNumber(place.worksCount), total: formatNumber(place.memberCount) }

  if (place.status === "AGREED") {
    return (
      <WhereToMeetCard
        title={t("venue.agreed.title")}
        date={date}
      >
        <p className="text-compact font-medium text-foreground">
          {t("venue.agreed.heading", { name: venue.name })}
        </p>
        <VenueSummary venue={venue}>
          <VenuePill tone="ok">{t("venue.agreed.pill", votes)}</VenuePill>
        </VenueSummary>
        <div className="flex flex-wrap gap-2 max-md:flex-col">
          <Button asChild>
            <Link
              to={ROUTES.kvintetDiscount}
              search={{ place: place.id }}
            >
              {t("venue.showDiscount")}
            </Link>
          </Button>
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
          <Button
            variant="ghost"
            onClick={onDetails}
          >
            {t("venue.details")}
          </Button>
        </div>
        <p className="text-small text-muted-foreground">{t("venue.agreed.hint")}</p>
      </WhereToMeetCard>
    )
  }

  const when = formatRelative(place.createdAt)
  const who = place.suggestedBy?.isMe
    ? t("venue.suggested.byYou", { when })
    : place.suggestedBy
      ? t("venue.suggested.by", { name: place.suggestedBy.name, when })
      : t("venue.suggested.bySomeone", { when })

  return (
    <WhereToMeetCard
      title={t("venue.title")}
      date={date}
    >
      <VenueSummary venue={venue}>
        <VenuePill tone="highlight">{t("venue.suggested.pill", votes)}</VenuePill>
      </VenueSummary>
      <p className="text-small text-muted-foreground">
        {who} {t("venue.decide", { needed: formatNumber(place.votesNeeded), total: votes.total })}
      </p>
      <div className="flex flex-wrap gap-2 max-md:flex-col">
        <Button
          asChild
          variant="outline"
        >
          <Link to={ROUTES.kvintetMessages}>{t("overview.active.openChat")}</Link>
        </Button>
        <Button
          variant="ghost"
          onClick={onDetails}
        >
          {t("venue.details")}
        </Button>
      </div>
    </WhereToMeetCard>
  )
}
