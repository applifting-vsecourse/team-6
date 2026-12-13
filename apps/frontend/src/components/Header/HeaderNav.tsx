import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { DisabledNavItem } from "@/components/Header/DisabledNavItem"
import { HeaderNavLink } from "@/components/Header/HeaderNavLink"
import { navItemsFor, type NavDisabled } from "@/components/Header/nav"
import { cn } from "@/lib/utils"

type HeaderNavProps = {
  className?: string
  disabledItems?: NavDisabled
  isAdmin?: boolean
  isMember?: boolean
}

export function HeaderNav({
  className,
  disabledItems,
  isAdmin = false,
  isMember = false,
}: HeaderNavProps) {
  const { t } = useTranslation()

  return (
    <nav
      aria-label={t("layout.mainNavigation")}
      className={cn("items-center gap-1", className)}
    >
      {navItemsFor(isMember).map((item) => {
        const reason = disabledItems?.[item.to]
        return reason ? (
          <DisabledNavItem
            key={item.to}
            reason={reason}
            className="rounded-sm px-3 py-2 text-label font-medium"
          >
            {t(item.labelKey)}
          </DisabledNavItem>
        ) : (
          <HeaderNavLink
            key={item.to}
            to={item.to}
          >
            {t(item.labelKey)}
          </HeaderNavLink>
        )
      })}
      {isAdmin ? <HeaderNavLink to={ROUTES.admin}>{t("nav.admin")}</HeaderNavLink> : null}
    </nav>
  )
}
