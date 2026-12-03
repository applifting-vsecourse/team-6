import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Button } from "@/components/ui/button"
import { formatNumber } from "@/lib/date"
import { cn } from "@/lib/utils"

import type { KvintetDetails } from "@/features/kvintet/api/kvintetApi"
import { HomeHero } from "@/features/kvintet/components/home/HomeHero"
import { InfoBlock, InfoBlocks } from "@/features/kvintet/components/home/InfoBlocks"
import { OverviewHeading } from "@/features/kvintet/components/home/OverviewHeading"
import { SeatFaces } from "@/features/kvintet/components/home/SeatFaces"
import { KvintetCover } from "@/features/kvintet/components/KvintetCover"
import { seatSeed, youFirst } from "@/features/kvintet/lib/memberSeats"

type FormingHomeProps = {
  kvintet: KvintetDetails
  firstName?: string
  /** The seed of your own face: your username, else your id. */
  ownSeed: string
}

/** One segment per member, filled for each who wants to start. */
function VoteBar({ voted, total }: { voted: number; total: number }) {
  const { t } = useTranslation()

  return (
    <div
      role="progressbar"
      aria-label={t("overview.blocks.voting")}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={voted}
      className="flex gap-1.5"
    >
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          className={cn("h-1.5 flex-1 rounded-full", index < voted ? "bg-highlight" : "bg-accent")}
        />
      ))}
    </div>
  )
}

/** Home while your kvintet forms (Figma "your kvintet is forming", M4): a teaser and a way in. */
export function FormingHome({ kvintet, firstName, ownSeed }: FormingHomeProps) {
  const { t } = useTranslation()
  const { members, capacity, voteStatus } = kvintet
  // With fewer than three people nobody can vote yet, as on the kvintet page.
  const hasVote = voteStatus.canVote || voteStatus.userHasVoted || members.length >= 3
  const counts = {
    seats: formatNumber(members.length),
    capacity: formatNumber(capacity),
    voted: formatNumber(voteStatus.votedCount),
    total: formatNumber(voteStatus.totalCount),
  }
  const nextStep = voteStatus.userHasVoted
    ? t("overview.forming.votedStatus")
    : voteStatus.canVote
      ? t("overview.blocks.nextStepVote")
      : t("overview.blocks.nextStepWait")

  return (
    <div className="flex flex-col gap-7">
      <OverviewHeading
        firstName={firstName}
        subtitle={t("overview.forming.subtitle")}
      />
      <HomeHero
        eyebrow={t("overview.hero.eyebrowForming")}
        title={kvintet.title}
        actions={
          <Button asChild>
            <Link to={ROUTES.kvintet}>{t("overview.hero.openKvintet")}</Link>
          </Button>
        }
        media={
          <KvintetCover
            cover={kvintet.cover}
            members={youFirst(members).map((member, index) =>
              seatSeed(kvintet, member, index, ownSeed),
            )}
            motion="always"
            className="h-52 w-full md:h-full md:min-h-72"
          />
        }
      >
        <p className="text-compact wrap-anywhere text-muted-foreground">
          {hasVote
            ? t("overview.hero.formingText", counts)
            : t("overview.hero.formingTextWaiting", counts)}
        </p>
      </HomeHero>
      <InfoBlocks>
        <InfoBlock title={t("overview.blocks.seats")}>
          <SeatFaces
            kvintet={kvintet}
            ownSeed={ownSeed}
            hasFreeSeats
          />
          <p>
            {t("overview.blocks.seatsTaken", { filled: counts.seats, capacity: counts.capacity })}
          </p>
        </InfoBlock>
        {hasVote ? (
          <InfoBlock title={t("overview.blocks.voting")}>
            <VoteBar
              voted={voteStatus.votedCount}
              total={voteStatus.totalCount}
            />
            <p>{t("overview.blocks.votingCount", { voted: counts.voted, total: counts.total })}</p>
          </InfoBlock>
        ) : null}
        <InfoBlock title={t("overview.blocks.nextStep")}>
          <p>{nextStep}</p>
        </InfoBlock>
      </InfoBlocks>
    </div>
  )
}
