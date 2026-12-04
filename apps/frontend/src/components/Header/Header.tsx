import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { HeaderLogo } from "@/components/Header/HeaderLogo"
import { HeaderNav } from "@/components/Header/HeaderNav"
import { LanguageSwitcher } from "@/components/Header/LanguageSwitcher"
import { MobileMenu } from "@/components/Header/MobileMenu"
import type { NavDisabled, PhoneNav } from "@/components/Header/nav"
import { ThemeSwitcher } from "@/components/Header/ThemeSwitcher"

type HeaderProps = {
  // Navigation is for signed-in users only; signed out there is nothing to list yet.
  hasNav?: boolean
  // Adds the "Admin" link to the navigation.
  isAdmin?: boolean
  // In a kvintet: the navigation gets the "Kvintet" page.
  isMember?: boolean
  // Items that stay visible but can't be used right now, with the reason for a tooltip.
  navDisabled?: NavDisabled
  // Onboarding: shows "Step 1 of 3" next to the logo.
  step?: { current: number; total: number }
  // What a phone gets for navigation; only "menu" draws the hamburger here.
  phoneNav?: PhoneNav
  // Signed out: the mobile menu gets the "Learn more" links.
  hasLearnMore?: boolean
  // Auth-aware slots (sign-in link / user dropdown, mobile menu account card and sign out).
  // Passed in so `components/` doesn't have to import from `features/auth`.
  userMenu?: ReactNode
  mobileTop?: ReactNode
  mobileBottom?: ReactNode
}

export function Header({
  hasNav = false,
  isAdmin = false,
  isMember = false,
  navDisabled,
  step,
  phoneNav = "menu",
  hasLearnMore,
  userMenu,
  mobileTop,
  mobileBottom,
}: HeaderProps) {
  const { t } = useTranslation()

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background px-4">
      <div className="mx-auto flex h-14 w-full max-w-300 items-center gap-3 md:h-16 md:gap-7">
        <div className="flex items-center gap-3">
          <HeaderLogo />
          {step ? (
            <p className="font-mono text-meta tracking-meta text-muted-foreground uppercase">
              <span className="hidden md:inline">
                {t("onboarding.stepProgress", { current: step.current, total: step.total })}
              </span>
              <span className="md:hidden">
                {t("onboarding.stepShort", { current: step.current, total: step.total })}
              </span>
            </p>
          ) : null}
        </div>
        {hasNav ? (
          <HeaderNav
            className="hidden md:flex"
            disabledItems={navDisabled}
            isAdmin={isAdmin}
            isMember={isMember}
          />
        ) : null}
        <div className="ml-auto flex items-center gap-3 md:gap-4.5">
          <LanguageSwitcher className="hidden md:flex" />
          <ThemeSwitcher className="hidden md:inline-flex" />
          {userMenu}
          {phoneNav === "menu" ? (
            <MobileMenu
              hasNav={hasNav}
              isAdmin={isAdmin}
              isMember={isMember}
              navDisabled={navDisabled}
              hasLearnMore={hasLearnMore}
              top={mobileTop}
              bottom={mobileBottom}
            />
          ) : null}
        </div>
      </div>
    </header>
  )
}
