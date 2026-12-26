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

type PauseVenueDialogProps = {
  venueName: string
  isOpen: boolean
  isPausing: boolean
  onClose: () => void
  onConfirm: () => void
}

const EFFECTS = ["tip", "agreed", "voting", "resume"] as const

export function PauseVenueDialog({
  venueName,
  isOpen,
  isPausing,
  onClose,
  onConfirm,
}: PauseVenueDialogProps) {
  const { t } = useTranslation()

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(isOpening) => {
        if (!isOpening) onClose()
      }}
    >
      <DialogContent isBottomSheet>
        <DialogHeader className="text-left">
          <DialogTitle className="text-h2 font-semibold text-foreground">
            {t("venue.admin.pauseDialog.title", { name: venueName })}
          </DialogTitle>
          <DialogDescription asChild>
            <ul className="flex list-outside list-disc flex-col gap-1.5 pl-4.5 text-compact text-foreground">
              {EFFECTS.map((effect) => (
                <li key={effect}>{t(`venue.admin.pauseDialog.${effect}`)}</li>
              ))}
            </ul>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="ghost"
            disabled={isPausing}
            onClick={onClose}
          >
            {t("venue.admin.cancel")}
          </Button>
          <Button
            variant="destructive"
            disabled={isPausing}
            onClick={onConfirm}
          >
            {t("venue.admin.pauseDialog.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
