import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { Face } from "@/components/AnonymousBlobatar"
import { formatPollDay } from "@/lib/date"
import { cn } from "@/lib/utils"

import type { Place } from "@/features/venue/api/placeApi"
import { venuePhotoUrl } from "@/features/venue/api/venueSchema"

import { LiveClock } from "./LiveClock"
import { VenuePhoto } from "./VenuePhoto"

export type DiscountHolder = { name: string; seed: string; kvintetTitle: string }

type DiscountTicketProps = { place: Place; holder: DiscountHolder }

/** What the staff look at (Figma V4m, V4mb): green with a running clock only on the meeting day. */
export function DiscountTicket({ place, holder }: DiscountTicketProps) {
  const { t } = useTranslation()
  const { venue, isDiscountOpen: isOpen } = place
  const date = formatPollDay(place.startsAt)
  const rows: { label: string; value: ReactNode }[] = [
    {
      label: t("venue.discount.member"),
      value: (
        <>
          <Face
            seed={holder.seed}
            motion="hover"
            className="size-5 shrink-0"
          />
          {holder.name}
        </>
      ),
    },
    { label: t("venue.discount.kvintet"), value: holder.kvintetTitle },
    {
      label: isOpen ? t("venue.discount.valid") : t("venue.discount.validOn"),
      value: isOpen ? t("venue.discount.today", { date }) : t("venue.discount.only", { date }),
    },
  ]

  return (
    <section
      className={cn(
        "flex flex-col items-center gap-3.5 rounded-lg border-2 bg-card p-5.5",
        isOpen ? "border-ok" : "border-border",
      )}
    >
      <p className="font-mono text-meta tracking-meta text-muted-foreground uppercase">
        {t("venue.discount.eyebrow")}
      </p>
      <VenuePhoto
        photoUrl={venuePhotoUrl(venue)}
        className="size-18 rounded-lg"
      />
      <h1 className="text-center text-h1-mobile font-semibold wrap-anywhere text-foreground">
        {venue.name}
      </h1>
      <p
        className={cn(
          "text-center text-h2 font-semibold wrap-anywhere",
          isOpen ? "text-ok" : "text-muted-foreground",
        )}
      >
        {venue.offer}
      </p>
      <dl className="flex w-full flex-col gap-2.5 border-t border-border pt-3.5">
        {rows.map(({ label, value }) => (
          <div
            key={label}
            className="flex items-baseline justify-between gap-4"
          >
            <dt className="shrink-0 text-small text-muted-foreground">{label}</dt>
            <dd className="flex min-w-0 items-center gap-2 text-right text-compact font-medium wrap-anywhere text-foreground">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      {isOpen ? (
        <div className="flex w-full flex-col items-center gap-0.5 rounded-lg bg-ok-soft px-2 py-3 text-center text-ok">
          <p className="flex items-center gap-2 text-h1-mobile font-semibold">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-full bg-ok motion-safe:animate-pulse"
            />
            <LiveClock />
          </p>
          <p className="text-small">{t("venue.discount.live")}</p>
        </div>
      ) : (
        <div className="flex w-full flex-col gap-0.5 rounded-lg bg-secondary px-3.5 py-3 text-center">
          <p className="text-compact font-medium text-foreground">
            {t("venue.discount.closedTitle")}
          </p>
          <p className="text-small text-muted-foreground">
            {t("venue.discount.closedText", { date })}
          </p>
        </div>
      )}
      {venue.conditions ? (
        <p className="text-center text-small text-muted-foreground">{venue.conditions}</p>
      ) : null}
    </section>
  )
}
