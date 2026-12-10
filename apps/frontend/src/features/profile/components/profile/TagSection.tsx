import { useTranslation } from "react-i18next"

import { useSlugLabel } from "@/lib/useSlugLabel"

import type { ProfileResponse } from "@/features/profile/api/profileApi"
import { EditLink } from "@/features/profile/components/profile/EditLink"
import { TagBadge } from "@/features/profile/components/TagBadge"

type TagSectionProps = {
  /** Which tags: also the onboarding page that asks for them. */
  kind: "teach" | "learn" | "interests"
  tags: NonNullable<ProfileResponse>["teaches"] | undefined
}

export function TagSection({ kind, tags = [] }: TagSectionProps) {
  const { t } = useTranslation()
  const label = useSlugLabel()

  return (
    <section className="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-4 md:gap-3 md:p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-h3 font-semibold text-foreground">{t(`profile.sections.${kind}`)}</h2>
        <EditLink page={kind} />
      </div>
      <div className="flex flex-wrap gap-2">
        {tags.length > 0 ? (
          tags.map((tag) => (
            <TagBadge
              key={tag.id}
              label={label("tags", tag.slug)}
              variant="readOnly"
            />
          ))
        ) : (
          <p className="text-small text-muted-foreground">{t(`profile.empty.${kind}`)}</p>
        )}
      </div>
    </section>
  )
}
