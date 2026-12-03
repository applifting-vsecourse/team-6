import { useId } from "react"
import { Link } from "@tanstack/react-router"
import { ChevronRight, Sparkles } from "lucide-react"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { SettingsCard } from "@/components/Header/SettingsCard"
import { useMascotContext } from "@/components/Mascot/MascotContext"
import { Button } from "@/components/ui/button"
import { SUPPORT_EMAIL } from "@/config/support"

import { MobileSignOut } from "@/features/auth/components/HeaderMenu"
import { useSession } from "@/features/auth/hooks/useSession"

const ROW =
  "flex min-h-11 items-center justify-between gap-3 px-3.5 py-2.5 text-compact text-foreground"

function Chevron() {
  return (
    <ChevronRight
      aria-hidden
      className="size-4 shrink-0 text-muted-foreground"
    />
  )
}

/**
 * Settings on the profile page, on a phone only: with the bottom tab bar there is no menu, so
 * what the menu and the footer held lives here.
 */
export function PhoneSettings() {
  const { t } = useTranslation()
  const { user } = useSession()
  const replayTour = useMascotContext()?.replayTour
  const titleId = useId()

  const links = [
    ...(user?.role === "admin" ? [{ to: ROUTES.admin, label: t("nav.admin") }] : []),
    { to: ROUTES.howItWorks, label: t("layout.howItWorks") },
    { to: ROUTES.codeOfConduct, label: t("layout.communityRules") },
    { to: ROUTES.privacy, label: t("layout.privacy") },
  ]

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 md:hidden"
    >
      <h2
        id={titleId}
        className="text-h3 font-semibold text-foreground"
      >
        {t("layout.settings")}
      </h2>
      <SettingsCard />
      <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
        {links.map((link) => (
          <li key={link.to}>
            <Link
              to={link.to}
              className={ROW}
            >
              {link.label}
              <Chevron />
            </Link>
          </li>
        ))}
        <li>
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className={ROW}
          >
            {t("layout.support")}
            <Chevron />
          </a>
        </li>
      </ul>
      {replayTour ? (
        <Button
          variant="outline"
          onClick={replayTour}
        >
          <Sparkles className="size-4" />
          {t("tour.replay")}
        </Button>
      ) : null}
      <MobileSignOut />
    </section>
  )
}
