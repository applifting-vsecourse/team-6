import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Blobatar } from "@/components/ui/blobatar"
import { Button } from "@/components/ui/button"
import { useMediaQuery } from "@/lib/useMediaQuery"

import {
  kvintetFeedQueryOptions,
  suggestedKvintets,
} from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { FeedKvintetCover } from "@/features/kvintet/components/FeedKvintetCover"
import { AlsoForYou } from "@/features/kvintet/components/home/AlsoForYou"
import { HomeError } from "@/features/kvintet/components/home/HomeError"
import { HomeHero } from "@/features/kvintet/components/home/HomeHero"
import { HomeLoading } from "@/features/kvintet/components/home/HomeLoading"
import { OverviewHeading } from "@/features/kvintet/components/home/OverviewHeading"
import { ReasonChips } from "@/features/kvintet/components/home/ReasonChips"
import { SwipeDeck } from "@/features/kvintet/components/home/SwipeDeck"
import { WhoIsIn } from "@/features/kvintet/components/home/WhoIsIn"
import { KvintetDetailsDialog } from "@/features/kvintet/components/KvintetDetailsDialog"
import { StartKvintetDialog } from "@/features/kvintet/components/StartKvintetDialog"
import { useJoinKvintet } from "@/features/kvintet/hooks/useJoinKvintet"
import { useLeftKvintet } from "@/features/kvintet/hooks/useLeftKvintet"

type NoKvintetHomeProps = {
  firstName?: string
  /** The seed of your own face, for the start dialog. */
  ownSeed: string
}

/** Home for someone who is onboarded and in no kvintet (Figma H2, H2b, H5, H6, M4 deck). */
export function NoKvintetHome({ firstName, ownSeed }: NoKvintetHomeProps) {
  const { t } = useTranslation()
  const feedQuery = useQuery(kvintetFeedQueryOptions())
  const joinKvintet = useJoinKvintet()
  const { title: remembered, clear } = useLeftKvintet()
  // Read once: the cache entry is cleared when Home is left, but a strict-mode remount keeps this.
  const [leftTitle] = useState(remembered)
  const [joiningId, setJoiningId] = useState<string | null>(null)
  const [isStartOpen, setIsStartOpen] = useState(false)
  // Below md the feed is a deck to swipe through (Figma M4); from md a hero and two cards.
  const isDesktop = useMediaQuery("(min-width: 768px)")

  useEffect(
    () => () => {
      clear()
    },
    [clear],
  )

  const handleJoin = (id: string) => {
    setJoiningId(id)
    joinKvintet.mutate(id, { onSettled: () => setJoiningId(null) })
  }

  const heading = (
    <OverviewHeading
      firstName={firstName}
      subtitle={isDesktop ? t("overview.noKvintet.leadBest") : t("overview.deck.lead")}
    />
  )

  if (feedQuery.isLoading) {
    return (
      <div className="flex flex-col gap-7">
        {heading}
        <HomeLoading />
      </div>
    )
  }
  if (feedQuery.isError) {
    return (
      <div className="flex flex-col gap-7">
        {heading}
        <HomeError onRetry={() => void feedQuery.refetch()} />
      </div>
    )
  }

  const items = feedQuery.data ? suggestedKvintets(feedQuery.data) : []
  const [best, ...others] = items
  const alsoForYou = others.slice(0, 2)
  const hasDeck = !isDesktop && items.length > 0

  return (
    <div className="flex flex-col gap-7">
      {heading}

      {leftTitle ? (
        <div className="flex items-center gap-3.5 rounded-lg border border-highlight bg-highlight-soft p-4.5">
          <div className="size-11 shrink-0 overflow-hidden rounded-full">
            <Blobatar
              name="left-notice-seat"
              className="size-11"
            />
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-compact font-medium wrap-anywhere text-foreground">
              {t("overview.noKvintet.leftNotice", { title: leftTitle })}
            </p>
            <p className="text-small text-muted-foreground">
              {t("overview.noKvintet.leftNoticeHint")}
            </p>
          </div>
        </div>
      ) : null}

      {hasDeck ? (
        <SwipeDeck
          items={items}
          joiningId={joiningId}
          onJoin={handleJoin}
          onStartOwn={() => setIsStartOpen(true)}
        />
      ) : best ? (
        <HomeHero
          eyebrow={t("overview.hero.bestMatch")}
          title={best.title}
          actions={
            <KvintetDetailsDialog
              kvintet={best}
              isJoining={joiningId === best.id}
              isDisabled={Boolean(joiningId)}
              onJoin={handleJoin}
              triggerLabel={t("kvintet.details.open")}
              triggerVariant="default"
              triggerClassName="h-10.5 max-sm:w-full"
            />
          }
          media={
            <FeedKvintetCover
              kvintet={best}
              // The one large group on the page: its eyes follow the pointer all the time.
              motion="always"
              className="h-52 w-full md:h-full"
            />
          }
        >
          <p className="line-clamp-2 text-compact wrap-anywhere text-muted-foreground">
            {best.description}
          </p>
          {/* Figma H2 has one row of two chips and no availability line; the details view has all. */}
          <ReasonChips
            kvintet={best}
            max={2}
          />
          <WhoIsIn kvintet={best} />
        </HomeHero>
      ) : (
        <p className="text-compact text-muted-foreground">{t("overview.noKvintet.empty")}</p>
      )}

      {!hasDeck && alsoForYou.length > 0 ? (
        <AlsoForYou
          items={alsoForYou}
          joiningId={joiningId}
          onJoin={handleJoin}
        />
      ) : null}

      {hasDeck ? null : (
        <div className="flex flex-col items-start justify-between gap-4 border-t border-border pt-5 sm:flex-row sm:items-center">
          <div className="flex flex-col gap-0.5">
            <p className="text-h3 font-semibold text-foreground">{t("overview.topThree.title")}</p>
            <p className="text-small text-muted-foreground">{t("overview.topThree.hint")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="ghost"
              onClick={() => setIsStartOpen(true)}
            >
              {t("overview.noKvintet.startOwn")}
            </Button>
            <Button
              variant="outline"
              asChild
            >
              <Link to={ROUTES.kvintetFeed}>{t("overview.topThree.feed")}</Link>
            </Button>
          </div>
        </div>
      )}

      <StartKvintetDialog
        isOpen={isStartOpen}
        onOpenChange={setIsStartOpen}
        avatarSeed={ownSeed || undefined}
      />
    </div>
  )
}
