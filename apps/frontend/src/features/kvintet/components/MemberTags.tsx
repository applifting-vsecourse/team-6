import { useTranslation } from "react-i18next"

import { cn } from "@/lib/utils"

import { TagRow } from "@/features/kvintet/components/TagRow"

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
