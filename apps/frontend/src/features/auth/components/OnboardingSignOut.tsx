import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"

import { useSignOut } from "@/features/auth/hooks/useSignOut"

/** Onboarding header: nothing but a way out. The mobile menu has its own sign out. */
export function OnboardingSignOut() {
  const { t } = useTranslation()
  const signOut = useSignOut()

  return (
    <Button
      variant="ghost"
      onClick={() => signOut.mutate()}
      disabled={signOut.isPending}
      className="hidden h-auto p-0 text-label font-normal text-muted-foreground hover:bg-transparent hover:text-foreground md:inline-flex"
    >
      {t("auth.signOut")}
    </Button>
  )
}
