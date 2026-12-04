import { useTranslation } from "react-i18next"

import { Badge } from "@/components/ui/badge"
import { Blobatar } from "@/components/ui/blobatar"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Skeleton } from "@/components/ui/skeleton"
import { formatPollDay, formatPollOption } from "@/lib/date"
import { getErrorMessage } from "@/lib/errorMessage"
import { cn } from "@/lib/utils"

import { useClosePoll, usePoll, useVotePoll } from "@/features/chat/hooks/usePoll"

/** How a member is drawn: the same seed as in the message list, or one person turns into two faces. */
export type PollMember = { userId: string; seed: string; name?: string | null }

type PollMessageProps = {
  pollId: number
  kvintetId: string
  currentUserId: string | undefined
  members: PollMember[]
}

export function PollMessage({ pollId, kvintetId, currentUserId, members }: PollMessageProps) {
  const { t } = useTranslation()
  const { data: poll, isError } = usePoll(pollId)
  const vote = useVotePoll(pollId, kvintetId, currentUserId)
  const close = useClosePoll(pollId, kvintetId)

  if (!poll) {
    return isError ? (
      <p className="text-small text-muted-foreground">{t("chat.poll.error")}</p>
    ) : (
      <Skeleton className="h-40 w-full rounded-lg" />
    )
  }

  const isClosed = poll.status === "CLOSED"
  const seedOf = new Map(members.map((member) => [member.userId, member.seed]))
  const toggle = (optionId: number, isTicked: boolean) => {
    const ticked = poll.options.filter((option) => option.mine).map((option) => option.id)
    vote.mutate(isTicked ? [...ticked, optionId] : ticked.filter((id) => id !== optionId))
  }
  // The most any option has: bars are drawn against the whole group, so a half-full bar is half the group.
  const leading = Math.max(0, ...poll.options.map((option) => option.voterIds.length))
  const leaders =
    leading > 0
      ? poll.options
          .filter((option) => option.voterIds.length === leading)
          .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      : []
  const isTied = !isClosed && leaders.length > 1
  const creator = members.find((member) => member.userId === poll.createdBy)?.name

  return (
    <div
      role="group"
      aria-labelledby={`poll-${pollId}-title`}
      className="flex w-full flex-col gap-3 rounded-lg border border-border bg-card p-3 md:p-4"
    >
      <div>
        <p
          id={`poll-${pollId}-title`}
          className="text-compact font-semibold text-foreground"
        >
          {t("chat.poll.title")}
        </p>
        <p className="text-small text-muted-foreground">
          {isClosed ? t("chat.poll.closedHint") : t("chat.poll.hint")}
        </p>
      </div>

      <ul className="flex flex-col gap-2">
        {poll.options.map((option) => {
          const count = option.voterIds.length
          const isChosen = isClosed && option.startsAt === poll.chosenStartsAt
          const id = `poll-${pollId}-option-${option.id}`
          return (
            <li key={option.id}>
              <label
                htmlFor={id}
                className={cn(
                  "relative flex min-h-11 items-center gap-3 overflow-hidden rounded-md border bg-card px-3 py-2",
                  isClosed ? "cursor-default" : "cursor-pointer",
                  option.mine || isChosen ? "border-highlight" : "border-border",
                  isClosed && !isChosen && "opacity-70",
                )}
              >
                {/* Share of the group that ticked it; decorative, the count is written out. */}
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 bg-highlight-soft"
                  style={{ width: `${(count / Math.max(1, poll.memberCount)) * 100}%` }}
                />
                <Checkbox
                  id={id}
                  checked={option.mine}
                  disabled={isClosed}
                  onCheckedChange={(checked) => toggle(option.id, checked === true)}
                  className="relative"
                />
                <span className="relative min-w-0 flex-1 text-compact font-medium text-foreground">
                  {formatPollOption(option.startsAt)}
                </span>
                {isTied && leaders.includes(option) ? (
                  <Badge
                    variant="secondary"
                    className="relative bg-highlight-soft text-highlight"
                  >
                    {t("chat.poll.tied")}
                  </Badge>
                ) : null}
                <span
                  aria-hidden="true"
                  className="relative flex gap-1"
                >
                  {option.voterIds.map((userId) => (
                    <Blobatar
                      key={userId}
                      name={seedOf.get(userId) ?? userId}
                      className="size-5 shrink-0"
                    />
                  ))}
                </span>
                <span className="relative w-4 text-right font-mono text-meta text-highlight">
                  <span aria-hidden="true">{count}</span>
                  <span className="sr-only">{t("chat.poll.votes", { count })}</span>
                </span>
              </label>
            </li>
          )
        })}
      </ul>

      {vote.isError || close.isError ? (
        <p
          role="alert"
          className="text-small text-destructive"
        >
          {getErrorMessage(vote.error ?? close.error)}
        </p>
      ) : null}

      {isTied ? (
        <div className="flex flex-col gap-2">
          <p className="text-small text-muted-foreground">
            {poll.canClose
              ? t("chat.poll.tiedChoose", { count: leaders.length })
              : creator
                ? t("chat.poll.tiedWaiting", { count: leaders.length, name: creator })
                : t("chat.poll.tiedWaitingCreator", { count: leaders.length })}
          </p>
          {poll.canClose ? (
            <div className="flex flex-wrap gap-2">
              {leaders.map((option) => (
                <Button
                  key={option.id}
                  variant="outline"
                  onClick={() => close.mutate(option.id)}
                  disabled={close.isPending}
                >
                  {t("chat.poll.confirm", { date: formatPollDay(option.startsAt) })}
                </Button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {!isClosed && !poll.canClose ? (
        <p className="text-small text-muted-foreground">
          {t("chat.poll.anyoneFrom", { date: formatPollOption(poll.anyoneCanCloseAt) })}
        </p>
      ) : null}

      <div className="flex items-center justify-between gap-3">
        <p className="text-small text-muted-foreground">
          {isClosed && poll.chosenStartsAt
            ? t("chat.poll.chosen", { date: formatPollOption(poll.chosenStartsAt) })
            : t("chat.poll.progress", { voted: poll.votedCount, total: poll.memberCount })}
          {isTied ? ` · ${t("chat.poll.tiedShort")}` : null}
        </p>
        {!isTied && poll.canClose && leaders[0] ? (
          <Button
            variant="outline"
            onClick={() => close.mutate(leaders[0]!.id)}
            disabled={close.isPending}
          >
            {t("chat.poll.confirm", { date: formatPollDay(leaders[0].startsAt) })}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
