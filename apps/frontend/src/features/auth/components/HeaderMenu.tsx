import { Link } from "@tanstack/react-router"
import { LogOut, Sparkles, User } from "lucide-react"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { GazeBlobatar } from "@/components/GazeBlobatar"
import { useMascotAnchor, useMascotContext } from "@/components/Mascot/MascotContext"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

import { useSession } from "@/features/auth/hooks/useSession"
import { useSignOut } from "@/features/auth/hooks/useSignOut"
import { seedOf } from "@/features/auth/lib/seedOf"

export function HeaderMenu({ hasTabBar = false }: { hasTabBar?: boolean }) {
  const { t } = useTranslation()
  const { user } = useSession()
  const signOut = useSignOut()
  const [anchorRef, isOccupied] = useMascotAnchor("header-avatar")
  const mascot = useMascotContext()
  const replayTour = mascot?.replayTour
  // While the mascot is on screen as this person's avatar (in onboarding, on the tour, and when
  // it lands here at the end), the real one steps aside so the face is never shown twice.
  const avatarClass = cn((isOccupied || mascot?.stage?.seed) && "invisible")

  if (!user) {
    return (
      <>
        <Link
          to={ROUTES.login}
          className="text-label font-medium text-foreground md:px-4.5 md:py-2.75"
        >
          {t("auth.signIn")}
        </Link>
        <Button
          asChild
          className="hidden md:inline-flex"
        >
          <Link to={ROUTES.signup}>{t("auth.signUp")}</Link>
        </Button>
      </>
    )
  }

  const phoneAvatar = (
    <span
      ref={anchorRef}
      className={cn("block size-8", avatarClass)}
    >
      <GazeBlobatar
        name={seedOf(user)}
        animate="always"
        className="size-full"
      />
    </span>
  )

  return (
    <>
      {/* On a phone: with the tab bar the avatar is a way to the profile, else it only says who
          is signed in and the menu holds everything else. */}
      {hasTabBar ? (
        <Link
          to={ROUTES.profile}
          aria-label={t("layout.viewProfile")}
          className="-mr-1.5 grid size-11 place-items-center rounded-lg md:hidden"
        >
          {phoneAvatar}
        </Link>
      ) : (
        <span className="md:hidden">{phoneAvatar}</span>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="hidden h-auto gap-2.5 p-0 text-label font-medium text-foreground hover:bg-transparent has-[>svg]:px-0 md:inline-flex"
          >
            <span
              ref={anchorRef}
              className={cn("block size-7.5", avatarClass)}
            >
              <GazeBlobatar
                name={seedOf(user)}
                animate="always"
                travel={7}
                className="size-full"
              />
            </span>
            {user.name.split(" ")[0]}
            <span
              aria-hidden
              className="text-small font-normal text-muted-foreground"
            >
              ▾
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-60"
        >
          <DropdownMenuLabel className="flex items-center gap-3 p-2.5">
            <GazeBlobatar
              name={seedOf(user)}
              animate="always"
              className="size-8"
            />
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm leading-none font-medium">{user.name}</span>
              {user.username ? (
                <span className="mt-1 truncate text-xs text-muted-foreground">
                  @{user.username}
                </span>
              ) : null}
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link to={ROUTES.profile}>
              <User className="size-4" />
              {t("nav.profile")}
            </Link>
          </DropdownMenuItem>
          {replayTour ? (
            <DropdownMenuItem onSelect={replayTour}>
              <Sparkles className="size-4" />
              {t("tour.replay")}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem
            onSelect={() => signOut.mutate()}
            disabled={signOut.isPending}
          >
            <LogOut className="size-4" />
            {t("auth.signOut")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
