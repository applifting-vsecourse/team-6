import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"

import { DeleteAccountDialog } from "@/features/account/components/DeleteAccountDialog"
import { useDeleteAccount } from "@/features/account/hooks/useDeleteAccount"

/** The way to delete the account, which asks first. */
export function DeleteAccountSection({ avatarSeed }: { avatarSeed: string }) {
  const { t } = useTranslation()
  const deleteAccount = useDeleteAccount()
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  return (
    <section className="flex flex-col items-start gap-2.5 border-t border-border pt-5 md:pt-6">
      <h2 className="text-h3 font-semibold text-foreground">{t("profile.dangerZone.title")}</h2>
      <p className="text-small text-muted-foreground md:text-compact">
        {t("profile.dangerZone.description")}
      </p>
      <Button
        variant="outline"
        onClick={() => setIsDialogOpen(true)}
        className="mt-1 w-full sm:w-auto"
      >
        {t("profile.dangerZone.button")}
      </Button>
      <DeleteAccountDialog
        isOpen={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onConfirm={() => deleteAccount.mutate()}
        isDeleting={deleteAccount.isPending}
        avatarSeed={avatarSeed}
      />
    </section>
  )
}
