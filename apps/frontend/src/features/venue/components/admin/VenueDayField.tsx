import { useState } from "react"
import { CalendarIcon } from "lucide-react"
import { cs, enUS } from "react-day-picker/locale"
import { useFormContext } from "react-hook-form"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { formatCalendarDate } from "@/lib/date"

import { parseDay, toDay } from "@/features/venue/lib/day"
import type { VenueFormValues } from "@/features/venue/lib/venueForm"

type VenueDayFieldProps = {
  name: "partnerFrom" | "partnerUntil"
  label: string
  hint?: string
  isPastDisabled?: boolean
}

/** A day that may stay empty: pressing the picked day again clears it. */
export function VenueDayField({ name, label, hint, isPastDisabled }: VenueDayFieldProps) {
  const { t, i18n } = useTranslation()
  const { control } = useFormContext<VenueFormValues>()
  const [isOpen, setIsOpen] = useState(false)

  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="content-start gap-1.5">
          <FormLabel>{label}</FormLabel>
          <Popover
            open={isOpen}
            onOpenChange={setIsOpen}
          >
            <PopoverTrigger asChild>
              <FormControl>
                <Button
                  ref={field.ref}
                  type="button"
                  variant="outline"
                  className="w-full justify-start overflow-hidden bg-card font-normal"
                >
                  <CalendarIcon aria-hidden="true" />
                  {field.value ? formatCalendarDate(parseDay(field.value)) : t("venue.form.noDay")}
                </Button>
              </FormControl>
            </PopoverTrigger>
            <PopoverContent
              align="start"
              className="w-auto p-0"
            >
              <Calendar
                mode="single"
                selected={field.value ? parseDay(field.value) : undefined}
                defaultMonth={field.value ? parseDay(field.value) : undefined}
                onSelect={(day) => {
                  field.onChange(day ? toDay(day) : "")
                  setIsOpen(false)
                }}
                locale={i18n.resolvedLanguage === "cs" ? cs : enUS}
                weekStartsOn={1}
                disabled={isPastDisabled ? { before: new Date() } : undefined}
              />
            </PopoverContent>
          </Popover>
          <FormDescription className="text-small empty:hidden">{hint}</FormDescription>
          <FormMessage className="text-small" />
        </FormItem>
      )}
    />
  )
}
