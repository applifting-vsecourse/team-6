import { useId, type ReactNode } from "react"
import { Link, useRouterState } from "@tanstack/react-router"
import { House, LayoutGrid, MessageCircle, User, Users, type LucideIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

import { ROUTES } from "@/app/routes"
import { formatNumber } from "@/lib/date"
import { useIsKeyboardOpen } from "@/lib/useVisualViewportVars"
import { cn } from "@/lib/utils"

type BottomTabBarProps = {
  // In a kvintet: the "Kvintet" and "Chat" tabs, and no feed (members can't browse it).
  isMember?: boolean
  // Unread chat messages, shown on the "Chat" tab.
  unreadCount?: number
  // False while a member's kvintet is still forming: the tab stays in place and says why.
  isChatOpen?: boolean
}

const TAB = "flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg"

/**
 * The navigation of a signed-in person on a phone (Figma `Bottom tab bar`), in place of the
 * hamburger. `data-tab-bar` is how the page makes room for it: `--tab-bar-h` in
 * `styles/global.css` repeats the bar's height, so change it along with the sizes here.
 */
export function BottomTabBar({
  isMember = false,
  unreadCount = 0,
  isChatOpen = true,
}: BottomTabBarProps) {
  const { t } = useTranslation()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  // The bar would squeeze whatever is being typed into.
  const isKeyboardOpen = useIsKeyboardOpen()

  // "page" on the tab's own page, "true" on a page that belongs under it.
  const currentOf = (to: string, under: readonly string[] = []) =>
    pathname === to ? ("page" as const) : under.includes(pathname) ? ("true" as const) : undefined

  const tab = (
    to:
      | typeof ROUTES.overview
      | typeof ROUTES.kvintet
      | typeof ROUTES.kvintetMessages
      | typeof ROUTES.profile
      | typeof ROUTES.kvintetFeed,
    label: string,
    icon: LucideIcon,
    under?: readonly string[],
    badge?: ReactNode,
  ) => (
    <Link
      to={to}
      activeOptions={{ exact: true }}
      aria-current={currentOf(to, under)}
      className={TAB}
    >
      <TabFace
        icon={icon}
        label={label}
        isCurrent={Boolean(currentOf(to, under))}
        badge={badge}
      />
    </Link>
  )

  return (
    <nav
      aria-label={t("layout.mainNavigation")}
      data-tab-bar
      hidden={isKeyboardOpen}
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-card pt-2 pr-[max(0.5rem,env(safe-area-inset-right))] pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(0.5rem,env(safe-area-inset-left))] md:hidden"
    >
      {tab(ROUTES.overview, t("nav.overview"), House)}
      {isMember ? (
        <>
          {tab(ROUTES.kvintet, t("nav.kvintet"), Users, [ROUTES.kvintetBegins])}
          {isChatOpen ? (
            tab(
              ROUTES.kvintetMessages,
              t("nav.chat"),
              MessageCircle,
              undefined,
              unreadCount > 0 ? (
                <>
                  <span
                    aria-hidden
                    className="absolute top-0 right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-highlight px-1 text-meta font-medium text-highlight-foreground"
                  >
                    {formatNumber(unreadCount)}
                  </span>
                  <span className="sr-only">
                    {t("layout.unreadMessages", { count: unreadCount })}
                  </span>
                </>
              ) : null,
            )
          ) : (
            <DisabledTab
              icon={MessageCircle}
              label={t("nav.chat")}
              reason={t("nav.chatDisabled")}
            />
          )}
        </>
      ) : (
        tab(ROUTES.kvintetFeed, t("nav.feedTab"), LayoutGrid)
      )}
      {tab(ROUTES.profile, t("nav.profile"), User, [ROUTES.admin])}
    </nav>
  )
}

function TabFace({
  icon: Icon,
  label,
  isCurrent,
  badge,
}: {
  icon: LucideIcon
  label: string
  isCurrent: boolean
  badge?: ReactNode
}) {
  return (
    <>
      <span
        className={cn(
          "relative grid h-8 w-14 place-items-center rounded-full",
          isCurrent ? "bg-highlight-soft text-highlight" : "text-muted-foreground",
        )}
      >
        <Icon
          aria-hidden
          className="size-6"
        />
        {badge}
      </span>
      <span
        className={cn(
          "max-w-full truncate",
          isCurrent ? "text-label font-medium text-highlight" : "text-small text-muted-foreground",
        )}
      >
        {label}
      </span>
    </>
  )
}

/** A tooltip does not open on a tap, so the reason is a toast, and a description for readers. */
function DisabledTab({ icon, label, reason }: { icon: LucideIcon; label: string; reason: string }) {
  const reasonId = useId()

  return (
    <>
      <button
        type="button"
        aria-disabled="true"
        aria-describedby={reasonId}
        onClick={() => toast.info(reason, { id: "tab-disabled" })}
        className={cn(TAB, "opacity-60")}
      >
        <TabFace
          icon={icon}
          label={label}
          isCurrent={false}
        />
      </button>
      <span
        id={reasonId}
        className="sr-only"
      >
        {reason}
      </span>
    </>
  )
}
