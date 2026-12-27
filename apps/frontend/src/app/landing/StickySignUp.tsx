import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Button } from "@/components/ui/button"

/**
 * On a phone, once the hero's buttons have scrolled out (Figma M1b). Sticky rather than fixed, so
 * at the end of the page it comes to rest above the footer instead of covering it. It sticks above
 * the tab bar of an onboarded person.
 */
export function StickySignUp({ isSignedIn }: { isSignedIn: boolean }) {
  const { t } = useTranslation()
  return (
    <div className="sticky bottom-[var(--tab-bar-h,0px)] z-30 flex items-center gap-3 border-t border-border bg-card px-4 pt-3 pb-6 shadow-lg animate-in fade-in slide-in-from-bottom-4 motion-reduce:animate-none md:hidden">
      <p className="min-w-0 flex-1 text-compact font-medium">{t("landing.sticky.title")}</p>
      <Button asChild>
        {isSignedIn ? (
          <Link to={ROUTES.overview}>{t("landing.goToOverview")}</Link>
        ) : (
          <Link to={ROUTES.signup}>{t("landing.createAccount")}</Link>
        )}
      </Button>
    </div>
  )
}
