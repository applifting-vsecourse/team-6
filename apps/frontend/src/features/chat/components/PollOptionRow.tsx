import { CalendarIcon, X } from "lucide-react"
import { cs, enUS } from "react-day-picker/locale"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { formatLongDate } from "@/lib/date"

export type PollRow = { key: number; date: Date | undefined; time: string }

type PollOptionRowProps = {
  row: PollRow
  number: number
  onChange: (change: Partial<PollRow>) => void
  /** Left out when the option cannot be removed. */
  onRemove?: () => void
}

/** One option of a new poll: a day and a time. */
export function PollOptionRow({ row, number, onChange, onRemove }: PollOptionRowProps) {
  const { t, i18n } = useTranslation()

  return (
    <li className="flex items-end gap-2">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Label>{t("chat.poll.sheet.day", { number })}</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full justify-start bg-card font-normal"
            >
              <CalendarIcon aria-hidden="true" />
              {row.date ? formatLongDate(row.date) : t("chat.poll.sheet.pickDay")}
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            className="w-auto p-0"
          >
            <Calendar
              mode="single"
              selected={row.date}
              onSelect={(date) => onChange({ date })}
              locale={i18n.resolvedLanguage === "cs" ? cs : enUS}
              weekStartsOn={1}
              disabled={{ before: new Date() }}
            />
          </PopoverContent>
        </Popover>
      </div>
      <div className="flex w-28 flex-col gap-1.5">
        <Label htmlFor={`poll-time-${row.key}`}>{t("chat.poll.sheet.time", { number })}</Label>
        <Input
          id={`poll-time-${row.key}`}
          type="time"
          value={row.time}
          onChange={(event) => onChange({ time: event.target.value })}
        />
      </div>
      {onRemove ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11 shrink-0"
          aria-label={t("chat.poll.sheet.remove", { number })}
          onClick={onRemove}
        >
          <X aria-hidden="true" />
        </Button>
      ) : null}
    </li>
  )
}
