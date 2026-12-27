import { Link } from "@tanstack/react-router"
import { sleepy } from "blobatar/expression"
import { ChevronRight } from "lucide-react"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { GazeBlobatar } from "@/components/GazeBlobatar"
import { Blobatar } from "@/components/ui/blobatar"
import { Button } from "@/components/ui/button"
import { SheetClose } from "@/components/ui/sheet"

import { useSession } from "@/features/auth/hooks/useSession"
import { seedOf } from "@/features/auth/lib/seedOf"

// Decorative faces for the signed-out menu: the three shapes and colours the Figma shows.
const GUEST_SEEDS = ["jana", "petr", "eva"] as const

/** Top of the mobile menu: who is signed in, or an invitation to join. */
export function MobileAccount() {
  const { t } = useTranslation()
  const { user } = useSession()

  if (!user) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-4.5">
        <div
          aria-hidden
          className="flex items-center"
        >
          {GUEST_SEEDS.map((seed) => (
            <Blobatar
              key={seed}
              name={seed}
              className="-mr-2 size-10 last:mr-0"
              blobatar={{ expression: sleepy }}
            />
          ))}
        </div>
        <p className="text-lg font-semibold text-foreground">{t("layout.findYourKvintet")}</p>
        <div className="flex w-full flex-col gap-2.5">
          <SheetClose asChild>
            <Button asChild>
              <Link to={ROUTES.signup}>{t("layout.createAccount")}</Link>
            </Button>
          </SheetClose>
          <SheetClose asChild>
            <Button
              asChild
              variant="outline"
            >
              <Link to={ROUTES.login}>{t("auth.signIn")}</Link>
            </Button>
          </SheetClose>
        </div>
      </div>
    )
  }

  // The card is the way to the profile on a phone: the desktop user menu is hidden there.
  return (
    <SheetClose asChild>
      <Link
        to={ROUTES.profile}
        className="flex items-center gap-4 rounded-lg border border-border bg-card p-4 short:py-2.5"
      >
        <GazeBlobatar
          name={seedOf(user)}
          animate="always"
          className="size-12 shrink-0"
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="truncate font-semibold text-foreground">{user.name}</p>
          <p className="truncate text-sm text-muted-foreground">{t("layout.viewProfile")}</p>
        </div>
        <ChevronRight
          aria-hidden
          className="size-4 text-muted-foreground"
        />
      </Link>
    </SheetClose>
  )
}
