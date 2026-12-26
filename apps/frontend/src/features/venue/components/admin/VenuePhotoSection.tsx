import { useId, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { VenuePhoto } from "@/features/venue/components/VenuePhoto"
import { preparePhoto, type PhotoProblem } from "@/features/venue/lib/photoFile"

import { VenueFormSection } from "./VenueFormSection"

type VenuePhotoSectionProps = {
  photoUrl: string | null
  onPick: (photo: Blob) => void
  onRemove: () => void
}

export function VenuePhotoSection({ photoUrl, onPick, onRemove }: VenuePhotoSectionProps) {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  const hintId = useId()
  const [problem, setProblem] = useState<PhotoProblem | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  const pick = async (file: File | undefined) => {
    if (!file) return
    const result = await preparePhoto(file)
    setProblem("problem" in result ? result.problem : null)
    if ("photo" in result) onPick(result.photo)
  }

  return (
    <VenueFormSection
      title={t("venue.form.photo")}
      description={t("venue.form.photoHint")}
    >
      <div
        className={cn(
          "flex flex-col items-center gap-2 rounded-[10px] border-2 border-dashed border-input bg-secondary px-4 py-6 text-center",
          isDragging && "border-highlight bg-highlight-soft",
        )}
        onDragOver={(event) => {
          event.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setIsDragging(false)
          void pick(event.dataTransfer.files[0])
        }}
      >
        {photoUrl ? (
          <VenuePhoto
            photoUrl={photoUrl}
            className="h-36 w-full max-w-72 rounded-md"
          />
        ) : null}
        <p className="text-compact font-medium">{t("venue.form.photoDrop")}</p>
        <p
          id={hintId}
          className="text-small text-muted-foreground"
        >
          {t("venue.form.photoRules")}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            type="button"
            variant="outline"
            className="bg-card"
            aria-describedby={hintId}
            onClick={() => inputRef.current?.click()}
          >
            {photoUrl ? t("venue.form.photoReplace") : t("venue.form.photoChoose")}
          </Button>
          {photoUrl ? (
            <Button
              type="button"
              variant="ghost"
              onClick={onRemove}
            >
              {t("venue.form.photoRemove")}
            </Button>
          ) : null}
        </div>
        {/* The button above opens it: a file input cannot be styled or translated. */}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png"
          hidden
          data-testid="venue-photo-input"
          onChange={(event) => {
            void pick(event.target.files?.[0])
            // Picking the same file again must fire the event again.
            event.target.value = ""
          }}
        />
      </div>
      {problem ? (
        <p
          role="alert"
          className="text-small text-destructive"
        >
          {t(`venue.form.photoProblems.${problem}`)}
        </p>
      ) : null}
    </VenueFormSection>
  )
}
