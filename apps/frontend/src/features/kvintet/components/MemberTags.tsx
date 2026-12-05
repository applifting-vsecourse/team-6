import { useId, useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { useSlugLabel } from "@/features/kvintet/lib/useSlugLabel"

/** Tags a row shows before "+N" (Figma "Member tags - rules"). */
const COLLAPSED_COUNT = 3

const CHIP = "rounded-full border px-3 py-1.5 text-small"

const ROWS = [
  {
    field: "teach",
    headingKey: "kvintet.members.teaches",
    chip: "border-highlight bg-highlight-soft text-highlight",
  },
  {
    field: "learn",
    headingKey: "kvintet.members.wantsToLearn",
    chip: "border-border bg-card text-foreground",
  },
  {
    field: "interests",
    headingKey: "kvintet.members.interests",
    chip: "border-transparent bg-secondary text-foreground",
  },
] as const

type TagRowProps = { heading: string; tags: string[]; chip: string; hasSideLabel: boolean }

function TagRow({ heading, tags, chip, hasSideLabel }: TagRowProps) {
  const { t } = useTranslation()
  const label = useSlugLabel()
  const headingId = useId()
  const [isExpanded, setIsExpanded] = useState(false)
  const hiddenCount = tags.length - COLLAPSED_COUNT

  return (
    <div
      className={cn("flex flex-col gap-1", hasSideLabel && "lg:flex-row lg:items-start lg:gap-5")}
    >
      <p
        id={headingId}
        className={cn(
          "font-mono text-meta tracking-meta text-muted-foreground uppercase",
          hasSideLabel && "lg:w-28 lg:shrink-0 lg:pt-2",
        )}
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
              {isExpanded
                ? t("kvintet.description.showLess")
                : t("kvintet.more", { count: hiddenCount })}
            </Button>
          </li>
        ) : null}
      </ul>
    </div>
  )
}

type MemberTagsProps = {
  /** Tag slugs. */
  teach: string[]
  learn: string[]
  interests: string[]
  /** Put each label beside its chips from `lg`; otherwise it sits above them. */
  hasSideLabels?: boolean
  className?: string
}

/** What a member teaches, wants to learn and is interested in; empty categories are left out. */
export function MemberTags({ hasSideLabels = false, className, ...tags }: MemberTagsProps) {
  const { t } = useTranslation()
  const rows = ROWS.filter((row) => tags[row.field].length > 0)

  if (rows.length === 0) {
    return (
      <p className={cn("text-small text-muted-foreground", className)}>
        {t("kvintet.members.noTopics")}
      </p>
    )
  }
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {rows.map((row) => (
        <TagRow
          key={row.field}
          heading={t(row.headingKey)}
          tags={tags[row.field]}
          chip={row.chip}
          hasSideLabel={hasSideLabels}
        />
      ))}
    </div>
  )
}
