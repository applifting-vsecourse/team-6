import { useFormState } from "react-hook-form"
import { useTranslation } from "react-i18next"

import type { VenueFormValues } from "@/features/venue/lib/venueForm"

/** On top of a long form: that something below is wrong, or why the server refused it. */
export function VenueFormErrors({ formError }: { formError: string | null }) {
  const { t } = useTranslation()
  const { errors, isSubmitted } = useFormState<VenueFormValues>()
  const count = Object.keys(errors).length

  if (!formError && !(isSubmitted && count > 0)) return null

  return (
    <div
      role="alert"
      className="flex flex-col gap-0.5 rounded-lg border border-destructive bg-destructive-soft p-4"
    >
      <p className="text-compact font-medium text-foreground">
        {count > 0 ? t("venue.form.errors.summary", { count }) : t("venue.form.errors.notSaved")}
      </p>
      <p className="text-small text-muted-foreground">
        {formError ?? t("venue.form.errors.required")}
      </p>
    </div>
  )
}
