import { createFileRoute } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { Seo } from "@/components/Seo"

import { DataRequestSection } from "@/features/account/components/DataRequestSection"
import { DeleteAccountSection } from "@/features/account/components/DeleteAccountSection"
import { authSessionQueryOptions } from "@/features/auth/api/authSessionQueryOptions"
import { PhoneSettings } from "@/features/auth/components/PhoneSettings"
import { useSession } from "@/features/auth/hooks/useSession"
import { BillingSection } from "@/features/billing/components/BillingSection"
import { profileQueryOptions } from "@/features/profile/api/profileApi"
import { ExpectationsSection } from "@/features/profile/components/profile/ExpectationsSection"
import { ProfileError } from "@/features/profile/components/profile/ProfileError"
import { ProfileIdentity } from "@/features/profile/components/profile/ProfileIdentity"
import { ProfileLoading } from "@/features/profile/components/profile/ProfileLoading"
import { RoleSection } from "@/features/profile/components/profile/RoleSection"
import { TagSection } from "@/features/profile/components/profile/TagSection"
import { WhenAndWhereSection } from "@/features/profile/components/profile/WhenAndWhereSection"
import { useProfile } from "@/features/profile/hooks/useProfile"
import { StudentStatusSection } from "@/features/student/components/StudentStatusSection"

export const Route = createFileRoute("/_ProtectedPages/profile")({
  loader: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(authSessionQueryOptions())
    if (session?.user?.id) {
      await context.queryClient
        .prefetchQuery(profileQueryOptions(session.user.id))
        .catch(() => undefined)
    }
  },
  component: ProfilePage,
})

/**
 * Your profile. It only picks the state and lists the sections; each is a component of its own.
 * The account, the session and the profile are separate features, so they meet here.
 */
function ProfilePage() {
  const { t } = useTranslation()
  const { user } = useSession()
  const { profile, isLoading, isError, error, refetch } = useProfile(user?.id)

  // An empty username falls back to the id, matching HeaderMenu and onboarding.
  // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
  const seed = user?.username || user?.id || "user"

  const renderState = () => {
    if (isLoading) return <ProfileLoading />
    if (isError) {
      return (
        <ProfileError
          error={error}
          onRetry={() => void refetch()}
        />
      )
    }
    return (
      <div className="mx-auto flex w-full max-w-[760px] flex-col gap-5 px-4 py-7 pb-10 md:py-12 md:pb-22">
        <ProfileIdentity
          profile={profile}
          name={user?.name ?? ""}
          username={user?.username ?? undefined}
          seed={seed}
        />
        <RoleSection profile={profile} />
        <TagSection
          kind="teach"
          tags={profile?.teaches}
        />
        <TagSection
          kind="learn"
          tags={profile?.learns}
        />
        <TagSection
          kind="interests"
          tags={profile?.interests}
        />
        <WhenAndWhereSection profile={profile} />
        <ExpectationsSection profile={profile} />
        <PhoneSettings />
        <StudentStatusSection avatarSeed={seed} />
        <BillingSection />
        <DataRequestSection />
        <DeleteAccountSection avatarSeed={seed} />
      </div>
    )
  }

  return (
    <>
      <Seo title={t("profile.title")} />
      {renderState()}
    </>
  )
}
