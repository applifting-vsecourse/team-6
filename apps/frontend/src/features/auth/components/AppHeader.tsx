import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Header } from "@/components/Header/Header"
import type { NavDisabled, PhoneNav } from "@/components/Header/nav"
import { Button } from "@/components/ui/button"

import { HeaderMenu } from "@/features/auth/components/HeaderMenu"
import { MobileAccount } from "@/features/auth/components/MobileAccount"
import { MobileReplayTour } from "@/features/auth/components/MobileReplayTour"
import { MobileSignOut } from "@/features/auth/components/MobileSignOut"
import { OnboardingSignOut } from "@/features/auth/components/OnboardingSignOut"
import { useSession } from "@/features/auth/hooks/useSession"

type AppHeaderProps = {
  // The sign-in page leaves the "Sign in" link out (it would be noise) and offers "Sign up" instead.
  hasAccount?: boolean
  // The user is in a kvintet, so the nav gets its page (decided by the layout, like `navDisabled`).
  isMember?: boolean
  // Nav items to show as unavailable, decided by the page layout (features can't import each other).
  navDisabled?: NavDisabled
  // Onboarding: swaps the nav for the step counter and a sign-out link.
  onboardingStep?: { current: number; total: number }
  // What a phone gets for navigation, decided by the layout too.
  phoneNav?: PhoneNav
}

export function AppHeader({
  hasAccount = true,
  isMember = false,
  navDisabled,
  onboardingStep,
  phoneNav = "menu",
}: AppHeaderProps) {
  const { t } = useTranslation()
  const { user } = useSession()

  if (!hasAccount) {
    return (
      <Header
        hasLearnMore
        userMenu={
          <Button
            asChild
            className="hidden md:inline-flex"
          >
            <Link to={ROUTES.signup}>{t("auth.signUp")}</Link>
          </Button>
        }
      />
    )
  }

  const isOnboarding = Boolean(user && onboardingStep)

  return (
    <Header
      hasNav={Boolean(user) && !isOnboarding}
      isAdmin={user?.role === "admin"}
      isMember={isMember}
      navDisabled={navDisabled}
      step={isOnboarding ? onboardingStep : undefined}
      phoneNav={phoneNav}
      hasLearnMore={!user}
      userMenu={
        isOnboarding ? <OnboardingSignOut /> : <HeaderMenu hasTabBar={phoneNav === "tabBar"} />
      }
      mobileTop={<MobileAccount />}
      mobileBottom={
        <>
          {/* The tour starts from Home; onboarding has no such page behind it, as with the desktop menu. */}
          {isOnboarding ? null : <MobileReplayTour />}
          <MobileSignOut />
        </>
      }
    />
  )
}
