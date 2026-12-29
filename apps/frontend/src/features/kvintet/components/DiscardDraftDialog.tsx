import { useTranslation } from "react-i18next"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

type DiscardDraftDialogProps = {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  onDiscard: () => void
}

/** Asks before the draft of a new kvintet is thrown away. */
export function DiscardDraftDialog({ isOpen, onOpenChange, onDiscard }: DiscardDraftDialogProps) {
  const { t } = useTranslation()

  return (
    <AlertDialog
      open={isOpen}
      onOpenChange={onOpenChange}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("kvintet.dialog.discardTitle")}</AlertDialogTitle>
          <AlertDialogDescription>{t("kvintet.dialog.discardDescription")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("kvintet.dialog.discardCancel")}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={onDiscard}
          >
            {t("kvintet.dialog.discardConfirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
