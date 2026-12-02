import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Seo } from "@/components/Seo"
import { Button } from "@/components/ui/button"

import type { KvintetDetails } from "@/features/kvintet/api/kvintetApi"
import { CommonTime } from "@/features/kvintet/components/CommonTime"
import { KvintetCover } from "@/features/kvintet/components/KvintetCover"
import { KvintetDescription } from "@/features/kvintet/components/KvintetDescription"
import { LeaveKvintetDialog } from "@/features/kvintet/components/LeaveKvintetDialog"
import { MemberRows } from "@/features/kvintet/components/MemberRows"
import { useLeftKvintet } from "@/features/kvintet/hooks/useLeftKvintet"
import { useMyKvintet } from "@/features/kvintet/hooks/useMyKvintet"
import { seatSeed, youFirst } from "@/features/kvintet/lib/memberSeats"

const COVER_CLASS = "h-48 w-full shrink-0 rounded-md md:h-56 md:w-80"

const LEAVE_BUTTON_CLASS =
  "cursor-pointer self-start text-label font-medium text-destructive underline underline-offset-2 transition-opacity hover:opacity-80"

/** The kvintet page while it forms: vote to start, who is here, leave. */
export function FormingKvintetPage({
  kvintet,
  ownSeed,
}: {
  kvintet: KvintetDetails
  /** The seed of your own face: your username, else your id. */
  ownSeed: string
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const myKvintet = useMyKvintet()
  const { remember } = useLeftKvintet()
  const [isLeaveDialogOpen, setIsLeaveDialogOpen] = useState(false)

  // Home says "You left ..." once, so the title travels with the user.
  const handleLeave = () => {
    const title = kvintet.title
    myKvintet.leave(undefined, {
      onSuccess: () => {
        remember(title)
        setIsLeaveDialogOpen(false)
        void navigate({ to: ROUTES.overview })
      },
    })
  }

  return (
    <>
      <Seo title={t("overview.title")} />
      <div className="w-full text-foreground">
        <div className="mx-auto flex max-w-7xl flex-col gap-7 px-6 py-12 pb-22 md:px-16 lg:px-28">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-h1-mobile font-semibold text-foreground md:text-h1">
              {t("overview.forming.heading")}
            </h1>
            <p className="text-compact text-muted-foreground md:text-lead">{kvintet.title}</p>
            <KvintetDescription
              text={kvintet.description}
              className="max-w-prose"
            />
          </div>

          <CommonTime kvintet={kvintet} />

          <div className="flex flex-col items-start gap-6 lg:flex-row">
            {/* Left Card: Vote & Table */}
            <div className="flex w-full flex-1 flex-col items-center gap-9 rounded-lg border border-border bg-card p-8 md:flex-row">
              <KvintetCover
                cover={kvintet.cover}
                members={youFirst(kvintet.members).map((m, i) => seatSeed(kvintet, m, i, ownSeed))}
                motion="always"
                className={COVER_CLASS}
              />

              <div className="flex w-full flex-1 flex-col items-center gap-3 text-center md:items-start md:text-left">
                {kvintet.voteStatus.canVote ||
                kvintet.voteStatus.userHasVoted ||
                kvintet.members.length >= 3 ? (
                  <>
                    <span className="font-mono text-meta font-medium tracking-meta text-highlight uppercase">
                      {t("overview.forming.seatsStatus", {
                        seats: kvintet.members.length,
                        capacity: kvintet.capacity,
                        voted: kvintet.voteStatus.votedCount,
                        total: kvintet.voteStatus.totalCount,
                      })}
                    </span>
                    <h2 className="text-subheading font-semibold text-foreground">
                      {t("overview.forming.canVoteTitle")}
                    </h2>
                    <p className="text-compact text-muted-foreground">
                      {t("overview.forming.canVoteDescription", {
                        count: kvintet.members.length,
                      })}
                    </p>
                    <div className="pt-1">
                      {!kvintet.voteStatus.userHasVoted ? (
                        <div className="flex w-full flex-col items-center gap-3 md:w-auto md:flex-row">
                          <Button
                            className="max-md:w-full"
                            onClick={() => myKvintet.vote()}
                            disabled={myKvintet.isVoting}
                          >
                            {myKvintet.isVoting
                              ? t("kvintet.vote.voting")
                              : t("overview.forming.voteButton")}
                          </Button>
                          <span className="text-small text-muted-foreground max-md:hidden">
                            {t("overview.forming.voteHint")}
                          </span>
                        </div>
                      ) : (
                        <p className="text-label font-medium text-highlight">
                          ✓ {t("kvintet.vote.voted")}
                        </p>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <span className="font-mono text-meta font-medium tracking-meta text-highlight uppercase">
                      {t("overview.forming.waitingSeatsStatus", {
                        seats: kvintet.members.length,
                        capacity: kvintet.capacity,
                      })}
                    </span>
                    <h2 className="text-subheading font-semibold text-foreground">
                      {t("overview.forming.waitingTitle")}
                    </h2>
                    <p className="text-compact text-muted-foreground">
                      {t("overview.forming.waitingDescription")}
                    </p>
                  </>
                )}
              </div>
            </div>

            {/* Right Card: Who's here */}
            <div className="flex w-full shrink-0 flex-col gap-3 rounded-lg border border-border bg-card p-5 lg:w-85">
              <div className="flex flex-col gap-0.5">
                <h3 className="text-h3 font-semibold text-foreground">
                  {t("overview.forming.whoTitle")}
                </h3>
                <p className="text-small text-muted-foreground">
                  {t("overview.forming.whoSubtitle")}
                </p>
              </div>

              <div className="flex flex-col divide-y divide-border">
                <MemberRows
                  kvintet={kvintet}
                  ownSeed={ownSeed}
                />
              </div>

              <button
                type="button"
                onClick={() => setIsLeaveDialogOpen(true)}
                className={`mt-1 ${LEAVE_BUTTON_CLASS}`}
              >
                {t("overview.forming.leaveKvintet")}
              </button>
            </div>
          </div>

          <LeaveKvintetDialog
            isOpen={isLeaveDialogOpen}
            onOpenChange={setIsLeaveDialogOpen}
            onConfirm={handleLeave}
            isLeaving={myKvintet.isLeaving}
            isActiveKvintet={false}
            isLastMember={kvintet.members.length === 1}
            avatarSeed={ownSeed || undefined}
          />
        </div>
      </div>
    </>
  )
}
