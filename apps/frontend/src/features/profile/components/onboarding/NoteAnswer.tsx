import { useTranslation } from "react-i18next"

import { Textarea } from "@/components/ui/textarea"
import { formatNumber } from "@/lib/date"
import { cn } from "@/lib/utils"

import { NOTE_MAX_LENGTH } from "@/features/profile/lib/onboardingDraft"
import { softFieldClass } from "@/features/profile/lib/optionStyles"

/** The free note to the others, with a counter that turns red over the limit. */
export function NoteAnswer({ note, onChange }: { note: string; onChange: (note: string) => void }) {
  const { t } = useTranslation()
  const isOver = note.length > NOTE_MAX_LENGTH

  return (
    <div className="flex flex-col gap-2.5">
      <Textarea
        value={note}
        onChange={(event) => onChange(event.target.value)}
        placeholder={t("onboarding.note.placeholder")}
        aria-label={t("onboarding.note.label")}
        aria-invalid={isOver}
        rows={5}
        className={cn("min-h-35 resize-none py-3.5 md:min-h-40", softFieldClass)}
      />
      <p
        className={cn(
          "text-right font-mono text-meta tracking-meta uppercase",
          isOver ? "text-destructive" : "text-muted-foreground",
        )}
      >
        {t("onboarding.note.counter", {
          count: formatNumber(note.length),
          max: formatNumber(NOTE_MAX_LENGTH),
        })}
      </p>
    </div>
  )
}
