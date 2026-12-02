import { useId, useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import type { KvintetMember } from "@/features/kvintet/api/kvintetApi"
import { useSlugLabel } from "@/features/kvintet/lib/useSlugLabel"

/** Tags a row shows before "+N" (Figma "Member tags - rules"). */
const COLLAPSED_COUNT = 3

const CHIP = "rounded-full border px-3 py-1.5 text-small"

const ROWS = [
  {
    field: "teachTags",
    headingKey: "kvintet.members.teaches",
    chip: "border-highlight bg-highlight-soft text-highlight",
  },
  {
    field: "learnTags",
    headingKey: "kvintet.members.wantsToLearn",
    chip: "border-border bg-card text-foreground",
  },
  {
    field: "interestTags",
    headingKey: "kvintet.members.interests",
    chip: "border-transparent bg-secondary text-foreground",
  },
] as const

function TagRow({ heading, tags, chip }: { heading: string; tags: string[]; chip: string }) {
  const { t } = useTranslation()
  const label = useSlugLabel()
  const headingId = useId()
  const [isExpanded, setIsExpanded] = useState(false)
  const hiddenCount = tags.length - COLLAPSED_COUNT

  return (
    // The label sits above the chips until the column is wide enough to put it beside them.
    <div className="flex flex-col gap-1 lg:flex-row lg:items-start lg:gap-5">
      <p
        id={headingId}
        className="font-mono text-meta tracking-meta text-muted-foreground uppercase lg:w-28 lg:shrink-0 lg:pt-2"
      >
        {heading}
      </p>
      <ul
        aria-labelledby={headingId}
        className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5"
      >
        {(isExpanded ? tags : tags.slice(0, COLLAPSED_COUNT)).map((slug) => (
          // A tag never wraps inside its chip; one wider than the row is cut.
          <li
            key={slug}
            title={label("tags", slug)}
            className={cn(CHIP, "max-w-full truncate", chip)}
          >
            {label("tags", slug)}
          </li>
        ))}
        {hiddenCount > 0 ? (
          <li>
            <Button
              type="button"
              variant={isExpanded ? "link" : "outline"}
              aria-expanded={isExpanded}
              aria-label={
                isExpanded
                  ? undefined
                  : t("kvintet.members.showAllTags", { count: hiddenCount, heading })
              }
              onClick={() => setIsExpanded((isPrevExpanded) => !isPrevExpanded)}
              className={cn(
                "h-auto",
                isExpanded
                  ? "p-0 px-1.5 text-small font-semibold text-highlight"
                  : cn(CHIP, "font-normal", chip),
              )}
            >
              {isExpanded ? t("kvintet.description.showLess") : `+${hiddenCount}`}
            </Button>
          </li>
        ) : null}
      </ul>
    </div>
  )
}

/** What a member teaches, wants to learn and is interested in; empty categories are left out. */
export function MemberTags({ member }: { member: KvintetMember }) {
  const { t } = useTranslation()
  const rows = ROWS.filter((row) => member[row.field].length > 0)

  if (rows.length === 0) {
    return (
      <p className="pt-2.5 text-small text-muted-foreground">{t("kvintet.members.noTopics")}</p>
    )
  }
  return (
    <div className="flex flex-col gap-2 pt-2.5">
      {rows.map((row) => (
        <TagRow
          key={row.field}
          heading={t(row.headingKey)}
          tags={member[row.field]}
          chip={row.chip}
        />
      ))}
    </div>
  )
}
