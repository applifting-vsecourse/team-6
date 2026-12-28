import { useState } from "react"
import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

import { ROUTES } from "@/app/routes"
import { Button } from "@/components/ui/button"
import { formatPollOption } from "@/lib/date"
import { getErrorMessage } from "@/lib/errorMessage"

import { venuePhotoUrl } from "@/features/venue/api/venueSchema"
import { useSetTipHidden, useSuggestPlace, useWhereToMeet } from "@/features/venue/hooks/usePlace"

import { SuggestedPlace } from "./SuggestedPlace"
import { VenueDetailsDialog } from "./VenueDetailsDialog"
import { VenueTip } from "./VenueTip"
import { WhereToMeetCard } from "./WhereToMeetCard"
import { WhereToMeetNote } from "./WhereToMeetNote"

const LINK = "h-auto p-0 text-small font-normal text-highlight underline"

type WhereToMeetProps = {
  kvintetId: string
  /** The card is in the chat now, so the chat has a new message. */
  onSuggested: () => void
}

/**
 * Where the kvintet meets once a date is set (#293, Figma B). It is an extra: without a date or a
 * partner near everyone, and while it loads or fails, the page simply has no such card.
 */
export function WhereToMeet({ kvintetId, onSuggested }: WhereToMeetProps) {
  const { t } = useTranslation()
  const { data } = useWhereToMeet(kvintetId)
  const suggest = useSuggestPlace(kvintetId)
  const hide = useSetTipHidden(kvintetId)
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)
  // Which declined card the member looked past to see the next tip; a newer one counts afresh.
  const [passedPlaceId, setPassedPlaceId] = useState<number | null>(null)

  if (!data?.meeting) return null
  const { meeting, venue, hidden, place, missingLocation } = data
  const when = formatPollOption(meeting.startsAt)
  const date = meeting.isFirst ? t("venue.firstMeeting", { date: when }) : when
  const setHidden = (isHidden: boolean) =>
    hide.mutate(isHidden, { onError: (error) => toast.error(getErrorMessage(error)) })

  if (hidden) {
    return (
      <WhereToMeetCard title={t("venue.title")}>
        <WhereToMeetNote
          text={
            hidden.name ? t("venue.hidden.by", { name: hidden.name }) : t("venue.hidden.bySomeone")
          }
          action={
            <Button
              variant="link"
              className={LINK}
              disabled={hide.isPending}
              onClick={() => setHidden(false)}
            >
              {t("venue.hidden.showAgain")}
            </Button>
          }
        />
      </WhereToMeetCard>
    )
  }

  if (place?.status === "DECLINED" && place.id !== passedPlaceId) {
    return (
      <WhereToMeetCard
        title={t("venue.title")}
        date={date}
      >
        <WhereToMeetNote
          text={t("venue.declined.text")}
          action={
            venue ? (
              <Button
                variant="link"
                className={LINK}
                onClick={() => setPassedPlaceId(place.id)}
              >
                {t("venue.declined.showAnother")}
              </Button>
            ) : null
          }
        />
      </WhereToMeetCard>
    )
  }

  if (missingLocation) {
    return (
      <WhereToMeetCard
        title={t("venue.title")}
        date={date}
      >
        <WhereToMeetNote
          text={t(`venue.missingLocation.${missingLocation}`)}
          action={
            missingLocation === "me" ? (
              <Link
                to={ROUTES.onboarding}
                search={{ page: "place", from: "kvintet" }}
                className="text-small text-highlight underline"
              >
                {t("venue.missingLocation.action")}
              </Link>
            ) : null
          }
        />
      </WhereToMeetCard>
    )
  }

  const openPlace = place?.status === "DECLINED" ? null : place
  const shownVenue = openPlace?.venue ?? venue
  if (!shownVenue) return null

  const suggestVenue = () =>
    suggest.mutate(shownVenue.id, {
      onSuccess: () => {
        setIsDetailsOpen(false)
        toast.success(t("venue.suggestedToast"))
        onSuggested()
      },
      onError: (error) => toast.error(getErrorMessage(error)),
    })

  return (
    <>
      {openPlace ? (
        <SuggestedPlace
          place={openPlace}
          date={date}
          onDetails={() => setIsDetailsOpen(true)}
        />
      ) : (
        <VenueTip
          venue={{ ...shownVenue, photoUrl: venuePhotoUrl(shownVenue) }}
          date={date}
          onSuggest={suggestVenue}
          isSuggesting={suggest.isPending}
          onDetails={() => setIsDetailsOpen(true)}
          onHide={() => setHidden(true)}
          isHiding={hide.isPending}
        />
      )}
      <VenueDetailsDialog
        venue={shownVenue}
        isOpen={isDetailsOpen}
        onOpenChange={setIsDetailsOpen}
        onSuggest={openPlace ? undefined : suggestVenue}
        isSuggesting={suggest.isPending}
      />
    </>
  )
}
