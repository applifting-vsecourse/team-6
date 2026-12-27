import { useState, type ReactNode } from "react"
import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Face } from "@/components/Face"
import { Button } from "@/components/ui/button"
import { formatRelative } from "@/lib/date"

import type { KvintetDetails } from "@/features/kvintet/api/kvintetApi"
import { KvintetPageLayout } from "@/features/kvintet/components/KvintetPageLayout"
import { META_LABEL } from "@/features/kvintet/lib/pageStyles"

const ICEBREAKER_KEYS = [
  "overview.active.icebreaker.q1",
  "overview.active.icebreaker.q2",
  "overview.active.icebreaker.q3",
  "overview.active.icebreaker.q4",
] as const

/** A chat message as this page and Home preview it. */
export type LastMessagePreview = {
  authorId: string | null
  authorName: string | null
  authorUsername: string | null
  body: string
  createdAt: string
  /** A line the app wrote, such as the confirmed date of a poll: it has no author. */
  isSystem?: boolean
}

type ActiveKvintetPageProps = {
  kvintet: KvintetDetails
  /** The seed of your own face: your username, else your id. */
  ownSeed: string
  currentUserId: string | undefined
  /** The newest message, poll or confirmed date (see `lastMessagePreview` in the chat). */
  lastMessage: LastMessagePreview | undefined
  unreadCount: number
  /** Sends the question to the chat; the page that owns the chat decides what happens next. */
  onSendIcebreaker: (question: string) => void
  isSendingIcebreaker: boolean
  /** The place for the next meeting, right under the common time; it belongs to another feature. */
  whereToMeet?: ReactNode
}

/** The kvintet page once it is active (Figma KP2): the chat first, then when to meet. */
export function ActiveKvintetPage({
  kvintet,
  ownSeed,
  currentUserId,
  lastMessage,
  unreadCount,
  onSendIcebreaker,
  isSendingIcebreaker,
  whereToMeet,
}: ActiveKvintetPageProps) {
  const { t } = useTranslation()
  const [icebreakerIndex, setIcebreakerIndex] = useState(0)
  const icebreakerKey =
    ICEBREAKER_KEYS[icebreakerIndex % ICEBREAKER_KEYS.length] ?? ICEBREAKER_KEYS[0]
  const isOwnMessage = Boolean(lastMessage && lastMessage.authorId === currentUserId)
  // The same seed as in the chat; a deleted account has none, so it gets no face.
  const authorSeed = isOwnMessage ? ownSeed : (lastMessage?.authorUsername ?? lastMessage?.authorId)

  return (
    <KvintetPageLayout
      kvintet={kvintet}
      ownSeed={ownSeed}
      status={
        <section className="flex flex-col gap-3.5 rounded-lg border border-border bg-card p-5 md:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2 className="text-h2 font-semibold text-foreground">
              {t("overview.active.chatHeading")}
            </h2>
            {lastMessage ? (
              <p className={META_LABEL}>
                {t("overview.active.lastMessageAgo", {
                  when: formatRelative(lastMessage.createdAt),
                })}
              </p>
            ) : null}
          </div>
          {lastMessage ? (
            <div className="flex items-start gap-3">
              {authorSeed ? (
                <Face
                  seed={authorSeed}
                  motion="hover"
                  className="size-8 shrink-0"
                />
              ) : null}
              <div className="flex min-w-0 flex-1 flex-col rounded-lg bg-secondary px-3.5 py-2.5">
                {lastMessage.isSystem ? null : (
                  <p className="truncate text-small text-muted-foreground">
                    {isOwnMessage
                      ? t("chat.you")
                      : (lastMessage.authorName ?? t("chat.deletedMember"))}
                  </p>
                )}
                <p className="line-clamp-3 text-compact wrap-anywhere text-foreground">
                  {lastMessage.body}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-compact text-muted-foreground">
              {t("overview.active.chatDescription")}
            </p>
          )}
          <Button
            asChild
            className="self-start max-md:w-full"
          >
            <Link to={ROUTES.kvintetMessages}>
              {unreadCount > 0
                ? t("overview.active.openChatUnread", { count: unreadCount })
                : t("overview.active.openChat")}
            </Link>
          </Button>
        </section>
      }
    >
      {whereToMeet}
      <section className="flex flex-col items-start gap-2.5 rounded-lg border border-border bg-card p-5 md:p-6">
        <h2 className={`w-full border-b border-border pb-1.5 font-medium ${META_LABEL}`}>
          {t("overview.active.forGroup")}
        </h2>
        <p className="text-label font-medium text-highlight">
          {t("overview.active.icebreaker.label")}
        </p>
        <p className="text-h3 font-semibold text-foreground">{t(icebreakerKey)}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            disabled={isSendingIcebreaker}
            onClick={() => onSendIcebreaker(t(icebreakerKey))}
          >
            {t("overview.active.icebreaker.send")}
          </Button>
          <Button
            variant="ghost"
            onClick={() => setIcebreakerIndex((prev) => (prev + 1) % ICEBREAKER_KEYS.length)}
          >
            {t("overview.active.icebreaker.another")}
          </Button>
        </div>
      </section>
    </KvintetPageLayout>
  )
}
