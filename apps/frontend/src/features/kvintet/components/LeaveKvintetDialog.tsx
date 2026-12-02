import type { ComponentProps } from "react"
import { useTranslation } from "react-i18next"

import { GazeBlobatar } from "@/components/GazeBlobatar"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

/** The text link on a kvintet page that opens this dialog. */
export function LeaveKvintetLink({ className, ...props }: ComponentProps<typeof Button>) {
  const { t } = useTranslation()

  return (
    <Button
      type="button"
      variant="link"
      className={cn(
        "h-auto self-start p-0 text-destructive underline underline-offset-2 hover:opacity-80",
        className,
      )}
      {...props}
    >
      {t("overview.forming.leaveKvintet")}
    </Button>
  )
}

type LeaveKvintetDialogProps = {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  onConfirm: () => void
  isLeaving: boolean
  isActiveKvintet: boolean
  // The backend deletes the kvintet when its last member leaves.
  isLastMember: boolean
  avatarSeed?: string
}

export function LeaveKvintetDialog({
  isOpen,
  onOpenChange,
  onConfirm,
  isLeaving,
  isActiveKvintet,
  isLastMember,
  avatarSeed,
}: LeaveKvintetDialogProps) {
  const { t } = useTranslation()

  const title = isActiveKvintet
    ? t("kvintet.dialog.leaveActiveTitle")
    : t("kvintet.dialog.leaveTitle")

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
        {avatarSeed ? (
          <GazeBlobatar
            name={avatarSeed}
            animate="always"
            className="mx-auto size-14 sm:mx-0 sm:size-16"
          />
        ) : null}
        <DialogHeader className="gap-2 text-center sm:text-left">
          <DialogTitle className="text-h2 font-semibold text-foreground">{title}</DialogTitle>
          <DialogDescription className="text-compact text-muted-foreground sm:text-body">
            {description}
          </DialogDescription>
        </DialogHeader>

        {isActiveKvintet && !isLastMember ? (
          <div className="rounded-lg bg-destructive-soft px-3 py-2.5 text-small font-medium text-destructive">
            {t("kvintet.dialog.leaveActiveNotice")}
          </div>
        ) : null}

        <DialogFooter className="mt-2 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLeaving}
            className="w-full sm:w-auto"
          >
            {isActiveKvintet ? t("kvintet.dialog.stay") : t("kvintet.dialog.cancel")}
          </Button>
          <Button
            variant="destructive"
            onClick={onConfirm}
            disabled={isLeaving}
            className="w-full sm:w-auto"
          >
            {isLeaving
              ? t("kvintet.dialog.leaving")
              : isActiveKvintet
                ? t("kvintet.dialog.confirmLeaveActive")
                : t("kvintet.dialog.confirmLeave")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
