import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { DialogFooter } from "@/components/ui/dialog"
import { formatLongDate } from "@/lib/date"

import type { StudentStatus } from "@/features/student/api/studentApi"
import { StudentCodeHeader } from "@/features/student/components/StudentCodeHeader"

// The code field that had the focus is gone. Stable, so it runs once, when the button appears.
const focusOnMount = (button: HTMLButtonElement | null) => button?.focus()

type StudentCodeDoneProps = {
  status: StudentStatus
  avatarSeed: string
  onClose: () => void
}

/** The code was right (Figma S9c). */
export function StudentCodeDone({ status, avatarSeed, onClose }: StudentCodeDoneProps) {
  const { t } = useTranslation()
  const date = status.verifiedUntil ? formatLongDate(status.verifiedUntil) : ""

  return (
    <>
      <StudentCodeHeader
        avatarSeed={avatarSeed}
        isHappy
        title={t("student.success")}
      >
        {t("student.verified", { domain: status.domain, date })}
      </StudentCodeHeader>
      <p className="text-compact text-foreground">{t("student.nowFree")}</p>
      <DialogFooter>
        <Button
          ref={focusOnMount}
          onClick={onClose}
        >
          {t("student.done")}
        </Button>
      </DialogFooter>
    </>
  )
}
