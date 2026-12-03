import type { ReactNode } from "react"
import { Link, type LinkProps } from "@tanstack/react-router"
import { ChevronRight, Menu, X } from "lucide-react"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { DisabledNavItem } from "@/components/Header/DisabledNavItem"
import { LanguageSwitcher } from "@/components/Header/LanguageSwitcher"
import { navItemsFor, type NavDisabled } from "@/components/Header/nav"
import { ThemeSwitcher } from "@/components/Header/ThemeSwitcher"
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Wordmark } from "@/components/Wordmark"
import { SUPPORT_EMAIL } from "@/config/support"
import { formatNumber } from "@/lib/date"
import { useSwipeDownDismiss } from "@/lib/useSwipeDownDismiss"
import { cn } from "@/lib/utils"

type MobileMenuProps = {
  hasNav?: boolean
  isAdmin?: boolean
  // In a kvintet: the list gets the "Kvintet" page.
  isMember?: boolean
  navDisabled?: NavDisabled
  // Present when the user's kvintet has a chat; adds "Group chat" with the unread badge.
  chat?: { unreadCount: number }
  // Signed out: the "Learn more" links.
  hasLearnMore?: boolean
  // Auth-aware slots (account card at the top, sign out at the bottom). Passed in so
  // `components/` doesn't have to import from `features/auth`.
  top?: ReactNode
  bottom?: ReactNode
}

const ROW =
  "group flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-compact font-medium text-foreground short:py-2"
const DOT = "size-2 shrink-0 rounded-full bg-input"
const META_LABEL = "font-mono text-meta tracking-meta text-muted-foreground uppercase"

/** One row of a menu list: a dot, the label, an optional badge and a chevron. Closes the menu. */
function MenuLink({
  children,
  badge,
  isNav = false,
  ...props
}: LinkProps & { children: ReactNode; badge?: ReactNode; isNav?: boolean }) {
  return (
    <SheetClose asChild>
      <Link
        activeOptions={{ exact: true }}
        {...props}
        // Only the "Go to" rows show where you are; the data-status attribute is set by the router.
        className={cn(ROW, isNav && "data-[status=active]:bg-accent")}
      >
        <span
          aria-hidden
          className={cn(DOT, isNav && "group-data-[status=active]:bg-highlight")}
        />
        <span className="flex-1">{children}</span>
        {badge}
        <ChevronRight
          aria-hidden
          className="size-4 text-muted-foreground"
        />
      </Link>
    </SheetClose>
  )
}

export function MobileMenu({
  hasNav = false,
  isAdmin = false,
  isMember = false,
  navDisabled,
  chat,
  hasLearnMore = false,
  top,
  bottom,
}: MobileMenuProps) {
  const { t } = useTranslation()

  const { closeRef, handlers } = useSwipeDownDismiss(true)

  return (
    <Sheet>
      <SheetTrigger
        aria-label={t("layout.openMenu")}
        className="p-0.75 md:hidden"
      >
        <Menu className="size-5.5" />
      </SheetTrigger>
      <SheetContent
        side="top"
        showCloseButton={false}
        aria-describedby={undefined}
        className="h-svh gap-0 border-0"
        {...handlers}
      >
        {/* What a swipe down presses. */}
        <SheetClose
          ref={closeRef}
          aria-hidden
          tabIndex={-1}
          className="hidden"
        />
        <SheetTitle className="sr-only">{t("layout.menu")}</SheetTitle>
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4">
          <Wordmark />
          <SheetClose
            aria-label={t("layout.closeMenu")}
            className="p-1"
          >
            <X className="size-5.5" />
          </SheetClose>
        </div>

        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pt-4 pb-4 short:gap-2 short:pt-2 short:pb-2">
          {top}

          {hasNav ? (
            <nav
              aria-label={t("layout.mainNavigation")}
              className="flex flex-col gap-1"
            >
              <p className={cn(META_LABEL, "pb-1")}>{t("layout.goTo")}</p>
              {navItemsFor(isMember).map((item) => {
                const reason = navDisabled?.[item.to]
                return reason ? (
                  <DisabledNavItem
                    key={item.to}
                    reason={reason}
                    className={cn(ROW, "text-muted-foreground")}
                  >
                    <span
                      aria-hidden
                      className={DOT}
                    />
                    {t(item.labelKey)}
                  </DisabledNavItem>
                ) : (
                  <MenuLink
                    key={item.to}
                    to={item.to}
                    isNav
                  >
                    {t(item.labelKey)}
                  </MenuLink>
                )
              })}
              {chat ? (
                <MenuLink
                  to={ROUTES.kvintetMessages}
                  isNav
                  badge={
                    chat.unreadCount > 0 ? (
                      <span className="grid h-6 min-w-6 place-items-center rounded-full bg-highlight px-1.5 text-sm font-medium text-highlight-foreground">
                        <span className="sr-only">
                          {t("layout.unreadMessages", { count: chat.unreadCount })}
                        </span>
                        <span aria-hidden>{formatNumber(chat.unreadCount)}</span>
                      </span>
                    ) : null
                  }
                >
                  {t("layout.groupChat")}
                </MenuLink>
              ) : null}
              {isAdmin ? (
                <MenuLink
                  to={ROUTES.admin}
                  isNav
                >
                  {t("nav.admin")}
                </MenuLink>
              ) : null}
            </nav>
          ) : null}

          {hasLearnMore ? (
            <nav
              aria-label={t("layout.learnMore")}
              className="flex flex-col gap-1"
            >
              <p className={cn(META_LABEL, "pb-1")}>{t("layout.learnMore")}</p>
              <MenuLink to={ROUTES.howItWorks}>{t("layout.howItWorks")}</MenuLink>
              <MenuLink to={ROUTES.codeOfConduct}>{t("layout.communityRules")}</MenuLink>
            </nav>
          ) : null}

          <section className="flex flex-col gap-1.5">
            <p className={META_LABEL}>{t("layout.settings")}</p>
            <div className="flex flex-col divide-y divide-border rounded-lg border border-border">
              <div className="flex items-center justify-between px-3.5 py-2.5 short:py-1.5">
                <span className="text-compact text-foreground">{t("common.language")}</span>
                <LanguageSwitcher variant="pills" />
              </div>
              <div className="flex items-center justify-between px-3.5 py-2.5 short:py-1.5">
                <span className="text-compact text-foreground">{t("common.theme")}</span>
                <ThemeSwitcher variant="pills" />
              </div>
            </div>
          </section>

          <div className="mt-auto flex flex-col gap-3 pt-3 short:gap-2 short:pt-0">
            {bottom}
            <div className="flex justify-center gap-5 text-sm text-muted-foreground">
              <SheetClose asChild>
                <Link
                  to={ROUTES.codeOfConduct}
                  className="hover:underline"
                >
                  {t("layout.rules")}
                </Link>
              </SheetClose>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="hover:underline"
              >
                {t("layout.support")}
              </a>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
