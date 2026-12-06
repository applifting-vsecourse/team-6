import type { ReactNode } from "react"
import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { formatNumber } from "@/lib/date"
import { cn } from "@/lib/utils"

import {
  formingPreviewQueryOptions,
  type FormingPreviewItem,
} from "@/features/kvintet/api/formingPreviewQueryOptions"
import {
  kvintetFeedQueryOptions,
  suggestedKvintets,
} from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { FeedKvintetCover } from "@/features/kvintet/components/KvintetCover"
import { KvintetDetailsDialog } from "@/features/kvintet/components/KvintetDetailsDialog"
import { useJoinKvintet } from "@/features/kvintet/hooks/useJoinKvintet"
import { formatSharedPreferences } from "@/features/kvintet/lib/formatPreferences"
import { roleLabel, useSlugLabel } from "@/features/kvintet/lib/useSlugLabel"

// Figma A1 shows three cards.
const STRIP_SIZE = 3

// Same cap as the feed card: a row of at most two topic chips, the rest as "+N".
const MAX_TOPIC_CHIPS = 2

/** A teaser (Figma A1 / M1): the feed card without reasons, with a single action. */
function FormingCard({ kvintet, action }: { kvintet: FormingPreviewItem; action: ReactNode }) {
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
      {/* A phone has no room for it (Figma M1). */}
      <p className="line-clamp-3 text-small wrap-anywhere text-body max-sm:hidden">
        {kvintet.description}
      </p>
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
      <p className="truncate text-small text-muted-foreground">
        {formatSharedPreferences(kvintet, t)}
      </p>
      {action}
    </Card>
  )
}

/** The card's button where there is no details view to open. */
function CardLink({
  to,
  label,
}: {
  to: typeof ROUTES.signup | typeof ROUTES.overview
  label: string
}) {
  return (
    <Button
      asChild
      variant="outline"
      className="mt-auto w-full"
    >
      <Link to={to}>{label}</Link>
    </Button>
  )
}

/**
 * "Forming right now". A visitor sees the newest forming kvintets, anonymised by the server, and
 * is asked to sign up. Someone signed in without a kvintet (`canJoin`) sees the top suggestions
 * of their own feed instead, because only the feed carries what the details view shows; if the
 * feed is refused (an unfinished profile), they get the public ones with a way Home. Renders
 * nothing while loading, on an error and when there are none, so no heading ever stands over an
 * empty strip.
 */
export function FormingStrip({ canJoin = false }: { canJoin?: boolean }) {
  const { t } = useTranslation()
  const preview = useQuery(formingPreviewQueryOptions())
  const feed = useQuery({ ...kvintetFeedQueryOptions(), enabled: canJoin })
  const join = useJoinKvintet()
  const own = canJoin && feed.data ? suggestedKvintets(feed.data).slice(0, STRIP_SIZE) : undefined
  const items = canJoin && feed.isPending ? undefined : (own ?? preview.data?.items)
  if (!items?.length) return null

  const action = (index: number) => {
    const detailed = own?.[index]
    if (detailed) {
      return (
        <KvintetDetailsDialog
          kvintet={detailed}
          isJoining={join.isPending && join.variables === detailed.id}
          isDisabled={join.isPending}
          onJoin={join.mutate}
          triggerLabel={t("kvintet.details.open")}
          triggerClassName="mt-auto w-full"
        />
      )
    }
    return canJoin ? (
      <CardLink
        to={ROUTES.overview}
        label={t("landing.goToOverview")}
      />
    ) : (
      <CardLink
        to={ROUTES.signup}
        label={t("landing.forming.join")}
      />
    )
  }

  return (
    <section
      aria-labelledby="forming-strip-title"
      className="flex flex-col gap-3.5 max-md:pb-9 md:gap-6"
    >
      <div className="flex flex-col gap-1.5">
        <h2
          id="forming-strip-title"
          className="text-h2"
        >
          {t("landing.forming.title")}
        </h2>
        <p className="text-compact text-muted-foreground md:text-lead">
          {t("landing.forming.lead")}
        </p>
      </div>
      <ul className="grid gap-4.5 md:grid-cols-3">
        {items.map((kvintet, index) => (
          // Figma M1 shows two on a phone, A1 three.
          <li
            key={kvintet.id}
            className={cn("min-w-0", index >= 2 && "max-md:hidden")}
          >
            <FormingCard
              kvintet={kvintet}
              action={action(index)}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
