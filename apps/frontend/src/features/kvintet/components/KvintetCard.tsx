import type { MouseEvent } from "react"
import { useTranslation } from "react-i18next"

import { Card } from "@/components/ui/card"
import { formatNumber } from "@/lib/date"

import type { FeedKvintet } from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { FeedKvintetCover } from "@/features/kvintet/components/KvintetCover"
import { KvintetDetailsDialog } from "@/features/kvintet/components/KvintetDetailsDialog"
import { describeReason } from "@/features/kvintet/lib/describeReason"
import { formatSharedPreferences } from "@/features/kvintet/lib/formatPreferences"
import { roleLabel, useSlugLabel } from "@/features/kvintet/lib/useSlugLabel"

type KvintetCardProps = {
  kvintet: FeedKvintet
  isJoining: boolean
  // Another join is in flight; the user can only be in one kvintet.
  isDisabled: boolean
  onJoin: (kvintetId: string) => void
}

// Figma KE1: one row of at most two topic chips, the rest as "+N".
const MAX_TOPIC_CHIPS = 2

/**
 * A teaser (Figma K1, edge cases KE1): nothing can widen it or make it taller than its row, so
 * every text is clamped to a line count. The whole text, the roles with what each teaches and
 * the Join button are in the details view, which the card (or its button) opens.
 */
export function KvintetCard({ kvintet, isJoining, isDisabled, onJoin }: KvintetCardProps) {
  const { t } = useTranslation()
  const label = useSlugLabel()
  const freeSeats = Math.max(kvintet.capacity - kvintet.members.length, 0)
  const titleId = `kvintet-${kvintet.id}`
  const seatCount = t("kvintet.seatCount", {
    filled: formatNumber(kvintet.members.length),
    total: formatNumber(kvintet.capacity),
  })
  const shownCategories = kvintet.categories.slice(0, MAX_TOPIC_CHIPS)
  const moreCategories = kvintet.categories.length - shownCategories.length
  const [firstReason] = kvintet.reasons
  const moreReasons = kvintet.reasons.length - 1
  const roles = kvintet.members
    .map((member) => (member.position ? roleLabel(member.position, label) : t("kvintet.member")))
    .join(" · ")
  const shared = formatSharedPreferences(kvintet, t)

  // The whole card opens the details; the button inside is the keyboard way in, and the dialog
  // (portalled, but its clicks still bubble here through React) must not reopen itself.
  const openDetails = (event: MouseEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest("button, a, [role=dialog]")) return
    event.currentTarget.querySelector<HTMLButtonElement>("[data-details-trigger]")?.click()
  }

  return (
    // Not a button on purpose: the nested one is the accessible way in; a click anywhere else is
    // a convenience for the mouse.

    <Card
      aria-labelledby={titleId}
      onClick={openDetails}
      className="h-full min-w-0 cursor-pointer gap-2.5 rounded-lg px-4.5 py-4.5 transition-colors hover:border-input"
    >
      {/* Full bleed: Figma K1 / M8 put the cover edge to edge at the top of the card. */}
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
          {seatCount}
        </span>
      </div>
      <h2
        id={titleId}
        className="line-clamp-2 text-h3 font-semibold wrap-anywhere"
      >
        {kvintet.title}
      </h2>

      {/* A phone has no room for it; the details sheet carries it. */}
      <p className="line-clamp-3 text-small wrap-anywhere text-body max-sm:hidden">
        {kvintet.description}
      </p>

      {/* Its own block under a hairline (Figma KE1): the roles on one line in the normal text
          colour, cut with an ellipsis; the free seats are muted and always stay visible. */}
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

      {firstReason ? (
        <p className="flex min-w-0 gap-2">
          <span className="sr-only">{t("kvintet.reasons.label")} </span>
          <span className="min-w-0 truncate rounded-full border border-highlight bg-highlight-soft px-3 py-1.5 text-small text-highlight">
            {describeReason(firstReason, t, label)}
          </span>
          {moreReasons > 0 ? (
            <span className="shrink-0 rounded-full border border-highlight bg-highlight-soft px-3 py-1.5 text-small text-highlight">
              {t("kvintet.more", { count: moreReasons })}
            </span>
          ) : null}
        </p>
      ) : null}

      <p className="truncate text-small text-muted-foreground">{shared}</p>

      {/* Pushed to the bottom so the buttons line up across a row of cards of different height. */}
      <KvintetDetailsDialog
        kvintet={kvintet}
        isJoining={isJoining}
        isDisabled={isDisabled}
        onJoin={onJoin}
        triggerLabel={t("kvintet.details.open")}
        triggerClassName="mt-auto w-full"
      />
    </Card>
  )
}
