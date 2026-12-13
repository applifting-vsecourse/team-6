import { useSlugLabel } from "@/lib/useSlugLabel"

import type { ProfileResponse } from "@/features/profile/api/profileApi"

/**
 * The roles as text. `position` is the first role slug (or free text on seeded users), so it is
 * only a fallback for a profile without roles and still goes through the label lookup.
 */
export function useRoleLabels(profile: ProfileResponse): string {
  const label = useSlugLabel()
  const roles = profile?.roles?.length ? profile.roles : profile?.position ? [profile.position] : []
  return roles.map((role) => label("roles", role)).join(", ")
}
