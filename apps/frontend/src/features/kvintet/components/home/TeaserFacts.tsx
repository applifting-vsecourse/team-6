import { useTranslation } from "react-i18next"

import type { FeedKvintet } from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { describeReason } from "@/features/kvintet/lib/describeReason"
import { roleLabel, useSlugLabel } from "@/features/kvintet/lib/useSlugLabel"

/** The "WHO IS IN" block of a teaser (Figma KE1): roles on one line, free seats always visible. */
export function WhoIsIn({ kvintet }: { kvintet: FeedKvintet }) {
  const { t } = useTranslation()
  const label = useSlugLabel()
  const freeSeats = Math.max(kvintet.capacity - kvintet.members.length, 0)
  const roles = kvintet.members
    .map((member) => (member.position ? roleLabel(member.position, label) : t("kvintet.member")))
    .join(" · ")

  return (
    <div className="flex min-w-0 flex-col gap-1 border-t border-border pt-2.5">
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
  )
}

/** Why a kvintet suits you, as the chips of Figma H2; the first `max` of them, strongest first. */
export function ReasonChips({ kvintet, max }: { kvintet: FeedKvintet; max?: number }) {
  const { t } = useTranslation()
  const label = useSlugLabel()
  if (kvintet.reasons.length === 0) return null

  return (
    <ul
      aria-label={t("kvintet.reasons.label")}
      className="flex flex-wrap gap-2"
    >
      {kvintet.reasons.slice(0, max).map((reason) => {
        const text = describeReason(reason, t, label)
        return (
          <li
            key={text}
            className="max-w-full rounded-full border border-highlight bg-highlight-soft px-3 py-1.5 text-small wrap-anywhere text-highlight"
          >
            {text}
          </li>
        )
      })}
    </ul>
  )
}
