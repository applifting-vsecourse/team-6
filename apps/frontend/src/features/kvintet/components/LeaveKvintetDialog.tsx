import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

type LeaveKvintetDialogProps = {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  onConfirm: () => void
  isLeaving: boolean
  isActiveKvintet: boolean
  // The backend deletes the kvintet when its last member leaves.
  isLastMember: boolean
}

// Title, text and two buttons only: Figma KP5/MKP5 deliberately shows no blobatar or notice box.
export function LeaveKvintetDialog({
  isOpen,
  onOpenChange,
  onConfirm,
  isLeaving,
  isActiveKvintet,
  isLastMember,
}: LeaveKvintetDialogProps) {
  const { t } = useTranslation()

  const description = isLastMember
    ? t("kvintet.dialog.leaveLastMemberDescription")
    : isActiveKvintet
      ? t("kvintet.dialog.leaveActiveDescription")
      : t("kvintet.dialog.leaveProposalConfirm")

  return (
    <Dialog
      open={isOpen}
      onOpenChange={onOpenChange}
    >
      <DialogContent isBottomSheet>
        <DialogHeader className="gap-2 text-center sm:text-left">
          <DialogTitle className="text-h2 font-semibold text-foreground">
            {t("kvintet.dialog.leaveTitle")}
          </DialogTitle>
          <DialogDescription className="text-compact text-muted-foreground sm:text-body">
            {description}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="mt-2 flex flex-col gap-2.5 sm:flex-row sm:justify-end">
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={isLeaving}
            className="w-full sm:w-auto"
          >
            {t("kvintet.dialog.cancel")}
          </Button>
          <Button
            variant="destructive"
            onClick={onConfirm}
            disabled={isLeaving}
            className="w-full sm:w-auto"
          >
            {isLeaving ? t("kvintet.dialog.leaving") : t("kvintet.dialog.confirmLeave")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
