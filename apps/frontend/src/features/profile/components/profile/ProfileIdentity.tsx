import { GazeBlobatar } from "@/components/GazeBlobatar"

import type { ProfileResponse } from "@/features/profile/api/profileApi"
import { useRoleLabels } from "@/features/profile/hooks/useRoleLabels"

type ProfileIdentityProps = {
  profile: ProfileResponse
  name: string
  username: string | undefined
  /** The seed of your own face. */
  seed: string
}

/** Who you are: your face, your name and "@username · role". */
export function ProfileIdentity({ profile, name, username, seed }: ProfileIdentityProps) {
  const roleLabels = useRoleLabels(profile)
  const subtitle = [username ? `@${username}` : "", roleLabels].filter(Boolean).join(" · ")

  return (
    <section className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-5 text-center md:flex-row md:gap-6 md:p-7 md:text-left">
      <GazeBlobatar
        name={seed}
        title={name}
        animate="always"
        className="size-[88px] shrink-0 md:size-24"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h1 className="text-h1-mobile font-semibold tracking-tight text-foreground md:text-h1">
          {name}
        </h1>
        {subtitle ? (
          <p className="text-compact text-muted-foreground md:text-lead">{subtitle}</p>
        ) : null}
      </div>
    </section>
  )
}
