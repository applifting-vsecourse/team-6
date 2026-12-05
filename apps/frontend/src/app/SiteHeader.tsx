import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { BottomTabBar } from "@/components/TabBar/BottomTabBar"

import { AppHeader } from "@/features/auth/components/AppHeader"
import { useSession } from "@/features/auth/hooks/useSession"
import { useUnreadMessages } from "@/features/chat/hooks/useUnread"
import { useKvintetMembership } from "@/features/kvintet/hooks/useKvintetMembership"
import { useOnboardingState } from "@/features/profile/hooks/useOnboardingState"

type SiteHeaderProps = {
  hasAccount?: boolean
  onboardingStep?: { current: number; total: number }
}

/**
 * The app header, and on a phone the bottom tab bar of an onboarded person, on every page that
 * shows them, so a member sees the same thing on the landing page as in the app: "Kvintets"
 * unavailable in the header, the chat and its unread count on the bar. It lives here because the header's feature may not import
 * the kvintet, chat and profile features.
 */
export function SiteHeader({ hasAccount, onboardingStep }: SiteHeaderProps) {
  const { t } = useTranslation()
  const { user } = useSession()
  const { isOnboarded, isLoading: isProfileLoading } = useOnboardingState(user?.id)
  // The server only answers an onboarded person, and nobody else can be a member.
  const { isMember } = useKvintetMembership(isOnboarded)
  // Members can't browse other kvintets; say so instead of letting the page bounce them.
  const navDisabled = isMember ? { [ROUTES.kvintetFeed]: t("nav.kvintetFeedDisabled") } : undefined
  // Only members have a chat; the same poll says whether it has opened yet.
  const { unreadCount, isChatOpen } = useUnreadMessages(isMember)
  // Onboarding keeps the hamburger. While the profile loads, neither shows, so nothing flashes.
  const phoneNav = onboardingStep
    ? "menu"
    : isOnboarded
      ? "tabBar"
      : isProfileLoading
        ? "pending"
        : "menu"

  return (
    <>
      <AppHeader
        hasAccount={hasAccount}
        isMember={isMember}
        navDisabled={navDisabled}
        onboardingStep={onboardingStep}
        phoneNav={phoneNav}
      />
      {phoneNav === "tabBar" ? (
        <BottomTabBar
          isMember={isMember}
          unreadCount={unreadCount}
          isChatOpen={isChatOpen}
        />
      ) : null}
    </>
  )
}
