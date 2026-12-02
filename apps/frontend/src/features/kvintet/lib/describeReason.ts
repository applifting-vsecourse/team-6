import type { TFunction } from "i18next"

import type { FeedReason } from "@/features/kvintet/api/kvintetFeedQueryOptions"
import type { useSlugLabel } from "@/features/kvintet/lib/useSlugLabel"

/** One sentence on why a kvintet suits the user, with translated tags and categories. */
export function describeReason(
  reason: FeedReason,
  t: TFunction,
  label: ReturnType<typeof useSlugLabel>,
): string {
  switch (reason.code) {
    case "learn":
    case "teach":
    case "interest":
      return t(`kvintet.reasons.${reason.code}`, { tag: label("tags", reason.tag) })
    case "topic":
      return t("kvintet.reasons.topic", { category: label("categories", reason.category) })
    default:
      return t(`kvintet.reasons.${reason.code}`)
  }
}
