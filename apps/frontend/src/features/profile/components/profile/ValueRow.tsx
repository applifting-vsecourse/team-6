import { EditLink } from "@/features/profile/components/profile/EditLink"
import type { OnboardingPageId } from "@/features/profile/lib/onboardingPages"

type ValueRowProps = {
  label: string
  page: OnboardingPageId
  value: string
  emptyText: string
}

/** One answer of a section with its own "Edit": rows are split by a hairline, not by cards. */
export function ValueRow({ label, page, value, emptyText }: ValueRowProps) {
  return (
    <div className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
      <div className="flex min-w-0 flex-col gap-0.5">
        <dt className="text-small font-semibold text-foreground">{label}</dt>
        <dd className="text-compact text-muted-foreground md:text-body">{value || emptyText}</dd>
      </div>
      <EditLink page={page} />
    </div>
  )
}
