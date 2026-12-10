import { useTranslation } from "react-i18next"

import type { ProfileResponse } from "@/features/profile/api/profileApi"
import { EditLink } from "@/features/profile/components/profile/EditLink"
import { useRoleLabels } from "@/features/profile/hooks/useRoleLabels"
import { fieldOfRole, ROLE_FIELDS } from "@/features/profile/lib/roleFields"

/** The field and the role, e.g. "Marketing & sales · Marketing specialist". */
export function RoleSection({ profile }: { profile: ProfileResponse }) {
  const { t } = useTranslation()
  const roleLabels = useRoleLabels(profile)
  const field = ROLE_FIELDS.find((f) => f.id === fieldOfRole(profile?.roles?.[0] ?? ""))
  const summary = [field ? t(field.labelKey) : "", roleLabels].filter(Boolean).join(" · ")

  return (
    <section className="flex flex-col gap-1.5 rounded-xl border border-border bg-card p-4 md:p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-h3 font-semibold text-foreground">{t("profile.sections.role")}</h2>
        <EditLink page="role" />
      </div>
      <p className="text-compact text-muted-foreground md:text-body">
        {summary || t("profile.empty.role")}
      </p>
    </section>
  )
}
