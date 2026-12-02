import { useQuery } from "@tanstack/react-query"
import { createFileRoute, Navigate } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Seo } from "@/components/Seo"

import { authSessionQueryOptions } from "@/features/auth/api/authSessionQueryOptions"
import { useSession } from "@/features/auth/hooks/useSession"
import { messagesQueryOptions } from "@/features/chat/api/chatApi"
import { useUnreadMessages } from "@/features/chat/hooks/useUnread"
import { ActiveHome } from "@/features/kvintet/components/home/ActiveHome"
import { FormingHome } from "@/features/kvintet/components/home/FormingHome"
import { HomeError } from "@/features/kvintet/components/home/HomeError"
import { HomeLoading } from "@/features/kvintet/components/home/HomeLoading"
import { NoKvintetHome } from "@/features/kvintet/components/home/NoKvintetHome"
import { OverviewHeading } from "@/features/kvintet/components/home/OverviewHeading"
import { ProfileNotFinishedHome } from "@/features/kvintet/components/home/ProfileNotFinishedHome"
import { useMyKvintet } from "@/features/kvintet/hooks/useMyKvintet"
import { profileQueryOptions } from "@/features/profile/api/profileApi"

export const Route = createFileRoute("/_ProtectedPages/overview")({
  loader: async ({ context }) => {
    // Overview is open to any signed-in user without forced redirect to onboarding.
    await context.queryClient.ensureQueryData(authSessionQueryOptions())
  },
  component: OverviewPage,
})

/**
 * Home. It only decides which state applies; each state is a component of its own in
 * `features/kvintet/components/home`. The chat and the session belong to other features, so they
 * are read here and handed down.
 */
function OverviewPage() {
  const { t } = useTranslation()
  const { user } = useSession()

  const profileQuery = useQuery(profileQueryOptions(user?.id))
  const isOnboarded = Boolean(profileQuery.data?.onboardingCompletedAt)

  const myKvintet = useMyKvintet(isOnboarded)
  const kvintet = myKvintet.data
  const isActive = isOnboarded && kvintet?.status === "ACTIVE"

  const messagesQuery = useQuery({
    ...messagesQueryOptions(kvintet?.id ?? ""),
    enabled: Boolean(isActive && kvintet?.id),
    refetchInterval: false,
  })
  // The same query as the header's badge, so asking again costs nothing.
  const { unreadCount } = useUnreadMessages(isActive)

  const firstName = user?.name.split(" ")[0]
  const ownSeed = user?.username ?? user?.id ?? ""
  const isInitialLoading = profileQuery.isLoading || (isOnboarded && myKvintet.isLoading)
  const hasLoadError = profileQuery.isError || myKvintet.isError

  // First time in this active kvintet: the "Kvintet begins" page, once.
  if (isActive && kvintet && !kvintet.beginsSeen) {
    return (
      <Navigate
        to={ROUTES.kvintetBegins}
        replace
      />
    )
  }

  const renderState = () => {
    if (isInitialLoading || hasLoadError) {
      // Loading and error keep the greeting, so the page does not jump when it loads.
      return (
        <>
          <OverviewHeading firstName={firstName} />
          {isInitialLoading ? (
            <HomeLoading />
          ) : (
            <HomeError
              onRetry={() => {
                // Both can fail; refetch each one that did, so one retry clears them all.
                if (profileQuery.isError) void profileQuery.refetch()
                if (myKvintet.isError) void myKvintet.refetch()
              }}
            />
          )}
        </>
      )
    }
    if (!isOnboarded) {
      return (
        <>
          <OverviewHeading
            firstName={firstName}
            subtitle={t("overview.profileNotFinished.lead")}
          />
          <ProfileNotFinishedHome seed={user?.username ?? user?.id ?? "preview"} />
        </>
      )
    }
    if (!kvintet) {
      return (
        <NoKvintetHome
          firstName={firstName}
          ownSeed={ownSeed}
        />
      )
    }
    if (kvintet.status === "FORMING") {
      return (
        <FormingHome
          kvintet={kvintet}
          firstName={firstName}
          ownSeed={ownSeed}
        />
      )
    }
    return (
      <ActiveHome
        kvintet={kvintet}
        firstName={firstName}
        ownSeed={ownSeed}
        currentUserId={user?.id}
        // System lines ("kvintet_started", "Eva left") belong in the chat, not in this preview.
        lastMessage={messagesQuery.data?.messages.findLast((m) => m.kind === "USER")}
        unreadCount={unreadCount}
      />
    )
  }

  return (
    <>
      <Seo title={t("overview.title")} />
      {/* The same 1200 px column as the header (Figma H2 at 1440, M4 with 16 px on a phone). */}
      <div className="w-full px-4 text-foreground">
        <div className="mx-auto flex w-full max-w-300 flex-col gap-7 pt-5 pb-14 md:pt-12">
          {renderState()}
        </div>
      </div>
    </>
  )
}
