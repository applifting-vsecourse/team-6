import { Dialog, DialogContent } from "@/components/ui/dialog"

import { StudentCodeForm } from "@/features/student/components/StudentCodeForm"

type StudentCodeDialogProps = {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  /** Where the code went. */
  email: string
  avatarSeed: string
  onChangeEmail: () => void
  /** Puts the focus back once the dialog has closed. */
  onRestoreFocus: () => void
}

/** Entering the mailed student code (Figma S9, S9b, S9c, M11f). */
export function StudentCodeDialog({
  isOpen,
  onOpenChange,
  email,
  avatarSeed,
  onChangeEmail,
  onRestoreFocus,
}: StudentCodeDialogProps) {
  return (
    <Dialog
      open={isOpen}
      onOpenChange={onOpenChange}
    >
      <DialogContent
        isBottomSheet
        showCloseButton={false}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          onRestoreFocus()
        }}
        className="gap-4.5 sm:max-w-130 sm:rounded-2xl sm:px-8 sm:pt-8 sm:pb-7"
      >
        {/* Mounted only while open, so closing forgets the typed digits and any error. */}
        <StudentCodeForm
          email={email}
          avatarSeed={avatarSeed}
          onClose={() => onOpenChange(false)}
          onChangeEmail={onChangeEmail}
        />
      </DialogContent>
    </Dialog>
  )
}
