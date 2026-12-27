import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { Card } from "@/components/ui/card"
import { formatNumber } from "@/lib/date"

import type { FormingPreviewItem } from "@/features/kvintet/api/formingPreviewQueryOptions"
import { FeedKvintetCover } from "@/features/kvintet/components/FeedKvintetCover"
import { roleLabel, useSlugLabel } from "@/features/kvintet/lib/useSlugLabel"

// Same cap as the feed card: a row of at most two topic chips, the rest as "+N".
const MAX_TOPIC_CHIPS = 2

/** A teaser (Figma A1 / M1): the feed card without reasons, with a single action. */
export function FormingCard({
  kvintet,
  action,
}: {
  kvintet: FormingPreviewItem
  action: ReactNode
}) {
  const { t } = useTranslation()
  const label = useSlugLabel()
  const freeSeats = Math.max(kvintet.capacity - kvintet.members.length, 0)
  const titleId = `forming-${kvintet.id}`
  const shownCategories = kvintet.categories.slice(0, MAX_TOPIC_CHIPS)
  const moreCategories = kvintet.categories.length - shownCategories.length
  const roles = kvintet.members
    .map((member) => (member.position ? roleLabel(member.position, label) : t("kvintet.member")))
    .join(" · ")

  return (
    <Card
      aria-labelledby={titleId}
      className="h-full min-w-0 gap-2.5 rounded-lg px-4.5 py-4.5"
    >
      <FeedKvintetCover
        kvintet={kvintet}
        motion="hover"
        className="-mx-4.5 -mt-4.5 mb-1.5 h-40 shrink-0 rounded-t-lg sm:h-47.5"
      />
      <div className="flex min-w-0 items-start justify-between gap-3">
        <ul className="flex min-w-0 gap-2">
          {shownCategories.map((slug) => (
            <li
              key={slug}
              className="max-w-37.5 min-w-0 truncate rounded-full border border-border bg-card px-4 py-1.5 text-small text-foreground"
            >
              {label("categories", slug)}
            </li>
          ))}
          {moreCategories > 0 ? (
            <li className="shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-small text-foreground">
              {t("kvintet.more", { count: moreCategories })}
            </li>
          ) : null}
        </ul>
        <span className="shrink-0 pt-2.5 font-mono text-meta tracking-meta text-muted-foreground">
          {t("kvintet.seatCount", {
            filled: formatNumber(kvintet.memberCount),
            total: formatNumber(kvintet.capacity),
          })}
        </span>
      </div>
      <h3
        id={titleId}
        className="line-clamp-2 text-h3 font-semibold wrap-anywhere"
      >
        {kvintet.title}
      </h3>
      <div className="mt-1 flex min-w-0 flex-col gap-1.5 border-t border-border pt-3">
        <p className="font-mono text-meta tracking-meta text-muted-foreground uppercase">
          {t("kvintet.details.whoIsIn")}
        </p>
        <p className="flex min-w-0 gap-1.5 text-small text-foreground">
          <span className="min-w-0 truncate">{roles}</span>
          {freeSeats ? (
            <span className="shrink-0 text-muted-foreground">
              · {t("kvintet.freeSeats", { count: freeSeats })}
            </span>
          ) : null}
        </p>
      </div>
      {action}
    </Card>
  )
}
