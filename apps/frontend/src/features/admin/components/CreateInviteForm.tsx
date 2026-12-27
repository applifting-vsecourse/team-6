import { useId, useState } from "react"
import { CalendarIcon } from "lucide-react"
import { cs, enUS } from "react-day-picker/locale"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { formatCalendarDate } from "@/lib/date"
import { getErrorMessage } from "@/lib/errorMessage"

import { useCreateTrialInvite } from "@/features/admin/hooks/useTrialInvites"

// The link works through the whole picked day, in the admin's time zone.
const endOfDay = (day: Date) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate(), 23, 59, 59, 999)

export function CreateInviteForm() {
  const { t, i18n } = useTranslation()
  const fieldId = useId()
  const errorId = useId()
  const [day, setDay] = useState<Date | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)
  const create = useCreateTrialInvite()

  return (
    <form
      noValidate
      className="flex flex-col gap-2 md:flex-row md:items-end md:gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        if (!day) {
          setError(t("admin.invites.dayRequired"))
          return
        }
        setError(null)
        create.mutate(endOfDay(day), {
          onSuccess: () => setDay(undefined),
          onError: (e) => setError(getErrorMessage(e)),
        })
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={fieldId}>{t("admin.invites.validUntil")}</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              id={fieldId}
              type="button"
              variant="outline"
              className="w-full justify-start bg-card font-normal md:w-64"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
            >
              <CalendarIcon aria-hidden="true" />
              {day ? formatCalendarDate(day) : t("admin.invites.pickDay")}
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            className="w-auto p-0"
          >
            <Calendar
              mode="single"
              selected={day}
              onSelect={setDay}
              locale={i18n.resolvedLanguage === "cs" ? cs : enUS}
              weekStartsOn={1}
              disabled={{ before: new Date() }}
            />
          </PopoverContent>
        </Popover>
      </div>
      <Button
        type="submit"
        disabled={create.isPending}
      >
        {create.isPending ? t("admin.invites.creating") : t("admin.invites.create")}
      </Button>
      {error ? (
        <p
          id={errorId}
          className="text-small text-destructive md:self-center"
        >
          {error}
        </p>
      ) : null}
    </form>
  )
}
