import { useState } from "react"
import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { formatNumber, formatPollDay } from "@/lib/date"
import { getErrorMessage } from "@/lib/errorMessage"

import { venuePhotoUrl } from "@/features/venue/api/venueSchema"
import { usePlace, useVotePlace } from "@/features/venue/hooks/usePlace"

import { VenueDetailsDialog } from "./VenueDetailsDialog"
import { VenuePill } from "./VenuePill"
import { VenueSummary } from "./VenueSummary"

const CHIP =
  "rounded-full bg-card text-small font-normal data-[state=on]:border-highlight data-[state=on]:bg-highlight-soft data-[state=on]:text-highlight"

/** A partner venue suggested in the chat (Figma V2): two answers until most members pick one. */
export function PlaceMessage({ placeId }: { placeId: number }) {
  const { t } = useTranslation()
  const { data: place, isError } = usePlace(placeId)
  const vote = useVotePlace(placeId)
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)

  if (!place) {
    return isError ? (
      <p className="text-small text-muted-foreground">{t("venue.chat.error")}</p>
    ) : (
      <Skeleton className="h-44 w-full rounded-lg" />
    )
  }

  const { status, venue } = place
  const date = formatPollDay(place.startsAt)
  const total = formatNumber(place.memberCount)
  const works = formatNumber(place.worksCount)
  const elsewhere = formatNumber(place.elsewhereCount)
  const myVote = place.myVote === null ? "" : place.myVote ? "works" : "elsewhere"
  const titleId = `place-${placeId}-title`

  const details = (
    <Button
      variant="ghost"
      onClick={() => setIsDetailsOpen(true)}
    >
      {t("venue.details")}
    </Button>
  )
  const footnote = {
    VOTING: t("venue.chat.voting", {
      voted: formatNumber(place.worksCount + place.elsewhereCount),
      total,
    }),
    AGREED: t("venue.chat.agreed", { needed: formatNumber(place.votesNeeded), total }),
    DECLINED: t("venue.chat.declined"),
    REPLACED: t("venue.chat.replaced"),
    PARTNER_ENDED: t("venue.chat.partnerEnded", { name: venue.name }),
  }[status]

  return (
    <div
      role="group"
      aria-labelledby={titleId}
      className="flex w-full flex-col gap-3 rounded-lg border border-input bg-card p-4"
    >
      <p
        id={titleId}
        className="text-compact font-medium text-foreground"
      >
        {status === "AGREED"
          ? t("venue.chat.agreedTitle", { name: venue.name, date })
          : t("venue.chat.title", { date })}
      </p>
      <VenueSummary
        venue={{ ...venue, photoUrl: venuePhotoUrl(venue) }}
        isFaded={status !== "VOTING" && status !== "AGREED"}
      />

      {status === "VOTING" ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ToggleGroup
            type="single"
            variant="outline"
            spacing={2}
            value={myVote}
            disabled={!place.canVote || vote.isPending}
            aria-labelledby={titleId}
            className="flex-wrap"
            // "" is a second press of the same chip: a vote cannot be taken back, only changed.
            onValueChange={(value) => vote.mutate((value || myVote) === "works")}
          >
            <ToggleGroupItem
              value="works"
              className={CHIP}
            >
              {t("venue.chat.works", { votes: works })}
            </ToggleGroupItem>
            <ToggleGroupItem
              value="elsewhere"
              className={CHIP}
            >
              {t("venue.chat.elsewhere", { votes: elsewhere })}
            </ToggleGroupItem>
          </ToggleGroup>
          {details}
        </div>
      ) : null}
      {status === "AGREED" ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <VenuePill tone="ok">{t("venue.agreed.pill", { count: works, total })}</VenuePill>
          <div className="flex flex-wrap gap-2">
            {details}
            <Button
              asChild
              variant="outline"
            >
              <Link
                to={ROUTES.kvintetDiscount}
                search={{ place: place.id, from: "chat" }}
              >
                {t("venue.showDiscount")}
              </Link>
            </Button>
          </div>
        </div>
      ) : null}
      {status === "DECLINED" ? (
        <VenuePill tone="muted">
          {t("venue.chat.declinedPill", { votes: elsewhere, total })}
        </VenuePill>
      ) : null}
      {status === "PARTNER_ENDED" ? (
        <VenuePill tone="destructive">{t("venue.chat.partnerEndedPill")}</VenuePill>
      ) : null}

      {vote.isError ? (
        <p
          role="alert"
          className="text-small text-destructive"
        >
          {getErrorMessage(vote.error)}
        </p>
      ) : null}
      <p className="text-small text-muted-foreground">{footnote}</p>
      <VenueDetailsDialog
        venue={venue}
        isOpen={isDetailsOpen}
        onOpenChange={setIsDetailsOpen}
      />
    </div>
  )
}
