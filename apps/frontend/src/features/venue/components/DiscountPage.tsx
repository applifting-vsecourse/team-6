import { useEffect } from "react"
import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Seo } from "@/components/Seo"
import { StateAlert } from "@/components/StateAlert"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/errorMessage"

import { markDiscountShown } from "@/features/venue/api/placeApi"
import { usePlace } from "@/features/venue/hooks/usePlace"
import { mapsUrl } from "@/features/venue/lib/venueText"

import { DiscountTicket, type DiscountHolder } from "./DiscountTicket"

type DiscountPageProps = {
  placeId: number
  /** Opened from the card in the chat, so it leads back there. */
  from?: "chat"
  /** Null while the session or the kvintet is loading. */
  holder: DiscountHolder | null
}

/** The screen a member shows at the counter; it needs a place the group agreed on. */
export function DiscountPage({ placeId, from, holder }: DiscountPageProps) {
  const { t } = useTranslation()
  const { data: place, error, isError, refetch } = usePlace(placeId)
  const backTo = from === "chat" ? ROUTES.kvintetMessages : ROUTES.kvintet
  const isAgreed = place?.status === "AGREED"
  const canUse = Boolean(isAgreed && place.isDiscountOpen)

  // Only a count for the venue: a failure must not get between the member and the counter.
  useEffect(() => {
    if (canUse) markDiscountShown(placeId).catch(() => undefined)
  }, [canUse, placeId])

  return (
    <div className="mx-auto flex w-full max-w-110 flex-col gap-4 px-4 pt-5 pb-8 md:py-12">
      <Seo title={t("venue.discount.pageTitle")} />
      <Link
        to={backTo}
        className="self-start text-small text-muted-foreground hover:text-foreground"
      >
        ← {t(from === "chat" ? "venue.discount.backToChat" : "venue.discount.back")}
      </Link>
      {isError && !place ? (
        <StateAlert
          title={t("venue.discount.errorTitle")}
          text={getErrorMessage(error)}
        >
          <Button
            variant="outline"
            onClick={() => void refetch()}
          >
            {t("common.retry")}
          </Button>
        </StateAlert>
      ) : !place || !holder ? (
        <Skeleton className="h-120 w-full rounded-lg" />
      ) : !isAgreed ? (
        <p className="rounded-lg border border-border bg-card p-5 text-compact text-foreground">
          {t("venue.discount.notAgreed")}
        </p>
      ) : (
        <>
          <DiscountTicket
            place={place}
            holder={holder}
          />
          <p className="text-small text-muted-foreground">
            {canUse
              ? t("venue.discount.hintOpen")
              : t("venue.discount.hintClosed", { name: place.venue.name })}
          </p>
          {canUse ? null : (
            <Button
              asChild
              variant="outline"
            >
              <a
                href={mapsUrl(place.venue)}
                target="_blank"
                rel="noreferrer"
              >
                {t("venue.openInMaps")}
              </a>
            </Button>
          )}
        </>
      )}
      <Button asChild>
        <Link to={backTo}>{t("common.finish")}</Link>
      </Button>
    </div>
  )
}
