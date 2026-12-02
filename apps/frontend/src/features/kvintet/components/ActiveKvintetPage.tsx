import { useState } from "react"
import { Link, useNavigate } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Seo } from "@/components/Seo"
import { Button } from "@/components/ui/button"
import { formatDate, formatDayAndMonth } from "@/lib/date"

import type { KvintetDetails } from "@/features/kvintet/api/kvintetApi"
import { CommonTime } from "@/features/kvintet/components/CommonTime"
import { KvintetCover } from "@/features/kvintet/components/KvintetCover"
import { KvintetDescription } from "@/features/kvintet/components/KvintetDescription"
import { LeaveKvintetDialog } from "@/features/kvintet/components/LeaveKvintetDialog"
import { MemberRows } from "@/features/kvintet/components/MemberRows"
import { useLeftKvintet } from "@/features/kvintet/hooks/useLeftKvintet"
import { useMyKvintet } from "@/features/kvintet/hooks/useMyKvintet"
import { seatSeed, youFirst } from "@/features/kvintet/lib/memberSeats"

const ICEBREAKER_KEYS = [
  "overview.active.icebreaker.q1",
  "overview.active.icebreaker.q2",
  "overview.active.icebreaker.q3",
  "overview.active.icebreaker.q4",
] as const

const COVER_CLASS = "h-48 w-full shrink-0 rounded-md md:h-56 md:w-80"

const LEAVE_BUTTON_CLASS =
  "cursor-pointer self-start text-label font-medium text-destructive underline underline-offset-2 transition-opacity hover:opacity-80"

/** The kvintet page once it is active: the group, the chat, what to do before the next meeting. */
export type LastMessagePreview = {
  authorId: string | null
  authorName: string | null
  body: string
  createdAt: string
}

type ActiveKvintetPageProps = {
  kvintet: KvintetDetails
  /** The seed of your own face: your username, else your id. */
  ownSeed: string
  currentUserId: string | undefined
  /** The newest message a member wrote, never a system line. */
  lastMessage: LastMessagePreview | undefined
  unreadCount: number
  /** Sends the question to the chat; the page that owns the chat decides what happens next. */
  onSendIcebreaker: (question: string) => void
  isSendingIcebreaker: boolean
}

export function ActiveKvintetPage({
  kvintet,
  ownSeed,
  currentUserId,
  lastMessage,
  unreadCount,
  onSendIcebreaker,
  isSendingIcebreaker,
}: ActiveKvintetPageProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const myKvintet = useMyKvintet()
  const { remember } = useLeftKvintet()
  const [isLeaveDialogOpen, setIsLeaveDialogOpen] = useState(false)
  const [icebreakerIndex, setIcebreakerIndex] = useState(0)
  const icebreakerKey =
    ICEBREAKER_KEYS[icebreakerIndex % ICEBREAKER_KEYS.length] ?? ICEBREAKER_KEYS[0]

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
              {t("overview.active.heading")}
            </h1>
            <p className="text-compact text-muted-foreground md:text-lead">
              {t("overview.active.subtitle", {
                title: kvintet.title,
                count: kvintet.members.length,
                date: formatDayAndMonth(new Date(kvintet.activatedAt ?? kvintet.createdAt)),
              })}
            </p>
            <KvintetDescription
              text={kvintet.description}
              className="max-w-prose"
            />
          </div>

          <CommonTime kvintet={kvintet} />

          <div className="flex flex-col items-start gap-6 lg:flex-row">
            {/* Left Card: Group */}
            <div className="flex w-full flex-1 flex-col gap-6 rounded-lg border border-border bg-card p-8">
              <div className="flex flex-col items-center gap-8 md:flex-row">
                <KvintetCover
                  cover={kvintet.cover}
                  members={youFirst(kvintet.members).map((m, i) =>
                    seatSeed(kvintet, m, i, ownSeed),
                  )}
                  motion="always"
                  className={COVER_CLASS}
                />

                <div className="flex w-full flex-1 flex-col items-start gap-3.5">
                  <h3 className="text-h3 font-semibold text-foreground">
                    {t("overview.active.chatHeading")}
                  </h3>

                  {lastMessage ? (
                    <div className="flex w-full flex-col gap-1 rounded-md bg-secondary p-3 text-small">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-medium text-foreground">
                          {lastMessage.authorId === currentUserId
                            ? t("chat.you")
                            : (lastMessage.authorName ?? t("chat.deletedMember"))}
                        </span>
                        <span className="text-meta text-muted-foreground">
                          {formatDate(new Date(lastMessage.createdAt))}
                        </span>
                      </div>
                      <p className="line-clamp-2 text-small text-muted-foreground">
                        {lastMessage.body}
                      </p>
                    </div>
                  ) : (
                    <p className="text-compact text-muted-foreground">
                      {t("overview.active.chatDescription")}
                    </p>
                  )}

                  <Button asChild>
                    <Link to={ROUTES.kvintetMessages}>
                      {unreadCount > 0
                        ? t("overview.active.openChatUnread", { count: unreadCount })
                        : t("overview.active.openChat")}
                    </Link>
                  </Button>

                  <div className="flex w-full flex-col items-start gap-1 border-t border-border pt-3.5">
                    <button
                      type="button"
                      onClick={() => setIsLeaveDialogOpen(true)}
                      className={LEAVE_BUTTON_CLASS}
                    >
                      {t("overview.forming.leaveKvintet")}
                    </button>
                    <p className="text-small text-muted-foreground">
                      {t("overview.active.leaveHint")}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-border pt-6">
                <h3 className="text-h3 font-semibold text-foreground">
                  {t("overview.active.membersHeading")}
                </h3>
                <MemberRows
                  kvintet={kvintet}
                  ownSeed={ownSeed}
                />
              </div>
            </div>

            {/* Right Section: Before next meeting */}
            <div className="flex w-full shrink-0 flex-col gap-3 lg:w-90">
              <p className="font-mono text-meta font-medium tracking-meta text-muted-foreground uppercase">
                {t("overview.active.beforeMeeting")}
              </p>

              {/* Card 1: Icebreaker */}
              <div className="flex flex-col gap-2.5 rounded-lg border border-border bg-card p-5">
                <span className="text-label font-medium text-highlight">
                  {t("overview.active.icebreaker.label")}
                </span>
                <h3 className="text-h3 font-semibold text-foreground">{t(icebreakerKey)}</h3>
                <div className="flex items-center gap-2 pt-1">
                  <Button
                    variant="outline"
                    disabled={isSendingIcebreaker}
                    onClick={() => onSendIcebreaker(t(icebreakerKey))}
                  >
                    {t("overview.active.icebreaker.send")}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() =>
                      setIcebreakerIndex((prev) => (prev + 1) % ICEBREAKER_KEYS.length)
                    }
                  >
                    {t("overview.active.icebreaker.another")}
                  </Button>
                </div>
              </div>

              {/* Card 2: Tip */}
              <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-5">
                <span className="text-label font-medium text-highlight">
                  {t("overview.active.tip.label")}
                </span>
                <p className="text-compact text-muted-foreground">
                  {t("overview.active.tip.body")}
                </p>
              </div>

              {/* Card 3: Next meeting */}
              <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-5">
                <span className="text-label font-medium text-highlight">
                  {t("overview.active.nextMeeting.label")}
                </span>
                <p className="text-compact text-muted-foreground">
                  {t("overview.active.nextMeeting.body")}
                </p>
              </div>
            </div>
          </div>

          <LeaveKvintetDialog
            isOpen={isLeaveDialogOpen}
            onOpenChange={setIsLeaveDialogOpen}
            onConfirm={handleLeave}
            isLeaving={myKvintet.isLeaving}
            isActiveKvintet={true}
            isLastMember={kvintet.members.length === 1}
            avatarSeed={ownSeed || undefined}
          />
        </div>
      </div>
    </>
  )
}
