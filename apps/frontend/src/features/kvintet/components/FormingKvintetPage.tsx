import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { formatNumber } from "@/lib/date"

import type { KvintetDetails } from "@/features/kvintet/api/kvintetApi"
import { KvintetPageLayout, META_LABEL } from "@/features/kvintet/components/KvintetPageLayout"
import { VoteBar } from "@/features/kvintet/components/VoteBar"
import { useMyKvintet } from "@/features/kvintet/hooks/useMyKvintet"

/** Fewer people than this cannot vote to start. */
const VOTE_MINIMUM = 3

/** The kvintet page while it forms (Figma KP1, KP1b): vote to start, or wait for people. */
export function FormingKvintetPage({
  kvintet,
  ownSeed,
}: {
  kvintet: KvintetDetails
  /** The seed of your own face: your username, else your id. */
  ownSeed: string
}) {
  const { t } = useTranslation()
  const myKvintet = useMyKvintet()
  const { members, capacity, voteStatus } = kvintet
  const hasVote = voteStatus.canVote || voteStatus.userHasVoted || members.length >= VOTE_MINIMUM
  // One seat left: the question is whether to wait for exactly one person.
  const isOneShort = members.length === capacity - 1
  const counts = {
    seats: formatNumber(members.length),
    capacity: formatNumber(capacity),
    voted: formatNumber(voteStatus.votedCount),
    total: formatNumber(voteStatus.totalCount),
  }
  const progressLabel = hasVote
    ? t("overview.forming.voteProgress", counts)
    : t("overview.forming.votingOpens", { count: VOTE_MINIMUM })

  return (
    <KvintetPageLayout
      kvintet={kvintet}
      ownSeed={ownSeed}
      isCommonTimeSoFar={!hasVote}
      status={
        <section className="flex flex-col gap-3.5 rounded-lg border border-border bg-card p-5 md:p-7">
          <p className={META_LABEL}>
            {hasVote
              ? t("overview.forming.seatsStatus", counts)
              : t("overview.forming.waitingSeatsStatus", counts)}
          </p>
          <h2 className="text-h2 font-semibold text-foreground">
            {!hasVote
              ? t("overview.forming.waitingTitle")
              : isOneShort
                ? t("overview.forming.canVoteTitleLast")
                : t("overview.forming.canVoteTitle")}
          </h2>
          <p className="text-compact text-muted-foreground">
            {!hasVote
              ? t("overview.forming.waitingDescription")
              : isOneShort
                ? t("overview.forming.canVoteDescriptionLast", counts)
                : t("overview.forming.canVoteDescription", counts)}
          </p>
          <div className="flex flex-col gap-1.5">
            <p className={META_LABEL}>{progressLabel}</p>
            <VoteBar
              label={progressLabel}
              voted={hasVote ? voteStatus.votedCount : members.length}
              total={hasVote ? voteStatus.totalCount : VOTE_MINIMUM}
            />
          </div>
          {!hasVote ? null : voteStatus.userHasVoted ? (
            <p className="text-label font-medium text-highlight">✓ {t("kvintet.vote.voted")}</p>
          ) : (
            <div className="flex flex-col items-start gap-2">
              <Button
                className="max-md:w-full"
                onClick={() => myKvintet.vote()}
                disabled={myKvintet.isVoting}
              >
                {myKvintet.isVoting ? t("kvintet.vote.voting") : t("overview.forming.voteButton")}
              </Button>
              <p className="text-small text-muted-foreground">{t("overview.forming.voteHint")}</p>
            </div>
          )}
        </section>
      }
    />
  )
}
