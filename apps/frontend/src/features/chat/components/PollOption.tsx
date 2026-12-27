import { useTranslation } from "react-i18next"

import { Badge } from "@/components/ui/badge"
import { Blobatar } from "@/components/ui/blobatar"
import { Checkbox } from "@/components/ui/checkbox"
import { formatPollOption } from "@/lib/date"
import { cn } from "@/lib/utils"

import type { Poll } from "@/features/chat/api/pollApi"

type PollOptionProps = {
  id: string
  option: Poll["options"][number]
  memberCount: number
  /** Blobatar seeds by user id. */
  seedOf: ReadonlyMap<string, string>
  isClosed: boolean
  isChosen: boolean
  isTied: boolean
  onToggle: (isTicked: boolean) => void
}

/** One date of a poll: a tick box, who ticked it and how many. */
export function PollOption({
  id,
  option,
  memberCount,
  seedOf,
  isClosed,
  isChosen,
  isTied,
  onToggle,
}: PollOptionProps) {
  const { t } = useTranslation()
  const count = option.voterIds.length

  return (
    <li>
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
          style={{ width: `${(count / Math.max(1, memberCount)) * 100}%` }}
        />
        <Checkbox
          id={id}
          checked={option.mine}
          disabled={isClosed}
          onCheckedChange={(checked) => onToggle(checked === true)}
          className="relative"
        />
        <span className="relative min-w-0 flex-1 text-compact font-medium text-foreground">
          {formatPollOption(option.startsAt)}
        </span>
        {isTied ? (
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
}
