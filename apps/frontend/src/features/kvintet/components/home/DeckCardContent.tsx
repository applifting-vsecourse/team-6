import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { formatNumber } from "@/lib/date"

import type { FeedKvintet } from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { FeedKvintetCover } from "@/features/kvintet/components/FeedKvintetCover"
import { ReasonChips } from "@/features/kvintet/components/home/ReasonChips"
import { WhoIsIn } from "@/features/kvintet/components/home/WhoIsIn"
import { formatSharedPreferences } from "@/features/kvintet/lib/formatPreferences"
import { useSlugLabel } from "@/features/kvintet/lib/useSlugLabel"

/** The frame of a deck card. */
export const DECK_CARD = "overflow-hidden rounded-lg border border-border bg-card"

/** What a deck card shows, for the one in your hand and for the one uncovered under it. */
export function DeckCardContent({
  kvintet,
  titleId,
  motion,
  action,
}: {
  kvintet: FeedKvintet
  titleId?: string
  motion?: "hover"
  action: ReactNode
}) {
  const { t } = useTranslation()
  const label = useSlugLabel()

  return (
    <>
      <FeedKvintetCover
        kvintet={kvintet}
        motion={motion}
        className="h-48 w-full shrink-0"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-3 px-4.5">
        <div className="flex items-center justify-between gap-3">
          {kvintet.categories[0] ? (
            <span className="max-w-3/4 truncate rounded-full border border-border bg-card px-3.5 py-1.5 text-small text-foreground">
              {label("categories", kvintet.categories[0])}
            </span>
          ) : null}
          <span className="ml-auto shrink-0 font-mono text-meta tracking-meta text-muted-foreground">
            {t("kvintet.seatCount", {
              filled: formatNumber(kvintet.members.length),
              total: formatNumber(kvintet.capacity),
            })}
          </span>
        </div>
        <h2
          id={titleId}
          className="line-clamp-2 text-h2 font-semibold wrap-anywhere text-foreground"
        >
          {kvintet.title}
        </h2>
        <p className="line-clamp-2 text-compact wrap-anywhere text-muted-foreground">
          {kvintet.description}
        </p>
        <WhoIsIn kvintet={kvintet} />
        <ReasonChips kvintet={kvintet} />
        <p className="truncate text-small text-muted-foreground">
          {formatSharedPreferences(kvintet, t) || t("kvintet.preferences.nothingShared")}
        </p>
        <div className="mt-auto pt-1">{action}</div>
      </div>
    </>
  )
}
