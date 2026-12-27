import { useTranslation } from "react-i18next"

import type { FeedKvintet } from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { describeReason } from "@/features/kvintet/lib/describeReason"
import { useSlugLabel } from "@/features/kvintet/lib/useSlugLabel"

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
