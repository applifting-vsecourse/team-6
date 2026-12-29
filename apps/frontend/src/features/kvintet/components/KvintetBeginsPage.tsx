import { useEffect } from "react"
import { Link, Navigate } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Face } from "@/components/Face"
import { Seo } from "@/components/Seo"
import { Button } from "@/components/ui/button"
import { formatDayAndMonth, formatTime } from "@/lib/date"

import { HomeHero } from "@/features/kvintet/components/home/HomeHero"
import { KvintetCover } from "@/features/kvintet/components/KvintetCover"
import { KvintetPageError } from "@/features/kvintet/components/KvintetPageError"
import { KvintetPageLoading } from "@/features/kvintet/components/KvintetPageLoading"
import { useMarkBeginsSeen } from "@/features/kvintet/hooks/useMarkBeginsSeen"
import { useMyKvintet } from "@/features/kvintet/hooks/useMyKvintet"
import { seatSeed, youFirst } from "@/features/kvintet/lib/memberSeats"
import { roleLabel, useSlugLabel } from "@/features/kvintet/lib/useSlugLabel"

const TITLE_KEYS = { 3: "three", 4: "four", 5: "five" } as const

/** The moment a kvintet starts (Figma KP3, MKP3): who is in it, and the way to the chat. */
export function KvintetBeginsPage({ ownSeed }: { ownSeed: string }) {
  const { t } = useTranslation()
  const label = useSlugLabel()
  const { data: kvintet, isLoading, isError, refetch } = useMyKvintet()
  const isActive = kvintet?.status === "ACTIVE"
  const hasSeen = kvintet?.beginsSeen
  const { mutate: markSeen } = useMarkBeginsSeen()

  useEffect(() => {
    if (isActive && hasSeen === false) markSeen()
  }, [isActive, hasSeen, markSeen])

  if (isLoading) return <KvintetPageLoading />
  if (isError) {
    return (
      <KvintetPageError
        ownSeed={ownSeed}
        onRetry={() => void refetch()}
      />
    )
  }

  // Nothing has begun: no kvintet, or still forming.
  if (!kvintet || !isActive) {
    return (
      <Navigate
        to={ROUTES.overview}
        replace
      />
    )
  }

  const count = kvintet.members.length
  // Members can leave an ACTIVE kvintet, so a smaller group gets a title that names no number.
  const titleKey = TITLE_KEYS[count as keyof typeof TITLE_KEYS] ?? "other"
  const startedAt = kvintet.activatedAt ?? kvintet.createdAt
  const people = youFirst(kvintet.members).map((member, index) => {
    // `find(Boolean)` rather than `??`: an empty or blank name must fall through too.
    const name = [
      member.name?.trim().split(/\s+/)[0],
      member.role ? roleLabel(member.role, label) : null,
    ].find(Boolean)
    return {
      id: member.userId,
      name: name ?? t("kvintet.diagram.memberNumber", { number: index + 1 }),
      seat: seatSeed(kvintet, member, index, ownSeed),
    }
  })

  return (
    <>
      <Seo title={t(`kvintet.begins.title.${titleKey}`)} />
      <div className="w-full px-4 text-foreground">
        <div className="mx-auto w-full max-w-300 pt-4 pb-10 md:pt-12 md:pb-22">
          <HomeHero
            eyebrow={`${t("kvintet.begins.dateAt", {
              date: formatDayAndMonth(startedAt),
              time: formatTime(startedAt),
            })} · ${count === 5 ? t("kvintet.begins.eyebrowFive") : t("kvintet.begins.eyebrowStarted")}`}
            title={t(`kvintet.begins.title.${titleKey}`)}
            titleAs="h1"
            titleClassName="line-clamp-none"
            actions={
              <>
                <Button
                  asChild
                  className="max-md:w-full"
                >
                  <Link to={ROUTES.kvintetMessages}>{t("kvintet.begins.openChat")}</Link>
                </Button>
                <Button
                  asChild
                  variant="ghost"
                  className="max-md:w-full"
                >
                  <Link to={ROUTES.kvintet}>{t("kvintet.begins.seeMembers")}</Link>
                </Button>
              </>
            }
            media={
              <KvintetCover
                cover={kvintet.cover}
                members={people.map((person) => person.seat)}
                motion="always"
                className="h-56 w-full md:h-full md:min-h-82"
              />
            }
          >
            <p className="text-compact text-muted-foreground md:text-lead">
              {t("kvintet.begins.lead")}
            </p>
            <ul className="flex flex-wrap gap-x-2 gap-y-3 py-1">
              {people.map((person) => (
                <li
                  key={person.id}
                  className="flex w-14 flex-col items-center gap-1.5"
                >
                  <Face
                    seed={person.seat.seed}
                    motion="hover"
                    className="size-10"
                  />
                  <span
                    title={person.name}
                    className="w-full truncate text-center text-small"
                  >
                    {person.name}
                  </span>
                </li>
              ))}
            </ul>
          </HomeHero>
        </div>
      </div>
    </>
  )
}
