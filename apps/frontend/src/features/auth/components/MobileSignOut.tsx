import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"

import { useSession } from "@/features/auth/hooks/useSession"
import { useSignOut } from "@/features/auth/hooks/useSignOut"

/** Bottom of the mobile menu, signed in only. */
export function MobileSignOut() {
  const { t } = useTranslation()
  const { user } = useSession()
  const signOut = useSignOut()

  if (!user) return null

  return (
    <Button
      variant="outline"
      onClick={() => signOut.mutate()}
      disabled={signOut.isPending}
    >
      {t("auth.signOut")}
    </Button>
  )
}
