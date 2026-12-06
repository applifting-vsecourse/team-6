import { useState } from "react"
import { CalendarIcon, Loader2, Plus, X } from "lucide-react"
import { cs, enUS } from "react-day-picker/locale"
import { useTranslation } from "react-i18next"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { formatLongDate } from "@/lib/date"
import { getErrorMessage } from "@/lib/errorMessage"

import { POLL_MAX_OPTIONS, POLL_MIN_OPTIONS } from "@/features/chat/api/pollApi"
import { useCreatePoll } from "@/features/chat/hooks/usePoll"

type Row = { key: number; date: Date | undefined; time: string }

const DEFAULT_TIME = "18:00"
const newRow = (key: number): Row => ({ key, date: undefined, time: DEFAULT_TIME })
const initialRows = (): Row[] => [newRow(1), newRow(2)]

/** The picked day and time on the caller's clock; undefined while either is missing or not a valid HH:MM. */
const toDate = ({ date, time }: Row) => {
  if (!date || !/^\d{2}:\d{2}$/.test(time)) return undefined
  const [hours, minutes] = time.split(":").map(Number)
  const picked = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hours, minutes)
  return Number.isNaN(picked.getTime()) ? undefined : picked
}

type CreatePollSheetProps = {
  kvintetId: string
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
}

export function CreatePollSheet({ kvintetId, isOpen, onOpenChange }: CreatePollSheetProps) {
  const { t, i18n } = useTranslation()
  const create = useCreatePoll(kvintetId)
  const [rows, setRows] = useState<Row[]>(initialRows)
  const [nextKey, setNextKey] = useState(3)
  const [problem, setProblem] = useState<string>()

  const update = (key: number, change: Partial<Row>) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...change } : row)))

  const handleOpenChange = (isNextOpen: boolean) => {
    if (!isNextOpen) {
      setRows(initialRows())
      setNextKey(3)
      setProblem(undefined)
      create.reset()
    }
    onOpenChange(isNextOpen)
  }

  // The server checks all of this again; here it only saves a round trip and gives the reason.
  const validate = (dates: (Date | undefined)[]) => {
    const times = dates.map((date) => date?.getTime())
    if (times.some((time) => time === undefined)) return t("chat.poll.validation.incomplete")
    if (times.some((time) => (time ?? 0) <= Date.now())) return t("chat.poll.validation.past")
    if (new Set(times).size !== times.length) return t("chat.poll.validation.duplicate")
    return undefined
  }

  const submit = () => {
    const dates = rows.map(toDate)
    const reason = validate(dates)
    setProblem(reason)
    if (reason) return
    create.mutate(
      dates.flatMap((date) => (date ? [date.toISOString()] : [])),
      { onSuccess: () => handleOpenChange(false) },
    )
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={handleOpenChange}
    >
      <DialogContent
        isBottomSheet
        showCloseButton={false}
        className="gap-4.5 p-7 max-sm:gap-4 max-sm:p-4 max-sm:pt-3 sm:max-w-130 sm:rounded-lg"
      >
        <DialogHeader className="gap-0.5 text-left">
          <DialogTitle className="text-subheading leading-tight font-semibold">
            {t("chat.poll.sheet.title")}
          </DialogTitle>
          <DialogDescription className="text-small text-muted-foreground">
            {t("chat.poll.sheet.description", { max: POLL_MAX_OPTIONS })}
          </DialogDescription>
        </DialogHeader>

        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
          className="flex flex-col gap-4"
        >
          <ul className="flex flex-col gap-3">
            {rows.map((row, index) => (
              <li
                key={row.key}
                className="flex items-end gap-2"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <Label>{t("chat.poll.sheet.day", { number: index + 1 })}</Label>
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
                        onSelect={(date) => update(row.key, { date })}
                        locale={i18n.resolvedLanguage === "cs" ? cs : enUS}
                        weekStartsOn={1}
                        disabled={{ before: new Date() }}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="flex w-28 flex-col gap-1.5">
                  <Label htmlFor={`poll-time-${row.key}`}>
                    {t("chat.poll.sheet.time", { number: index + 1 })}
                  </Label>
                  <Input
                    id={`poll-time-${row.key}`}
                    type="time"
                    value={row.time}
                    onChange={(event) => update(row.key, { time: event.target.value })}
                    // iOS Safari's native time control ignores the set height and width unless its appearance is reset.
                    className="appearance-none"
                  />
                </div>
                {/* Two are the least a poll needs, so there is nothing to remove until a third is added. */}
                {rows.length > POLL_MIN_OPTIONS ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-11 shrink-0"
                    aria-label={t("chat.poll.sheet.remove", { number: index + 1 })}
                    onClick={() => setRows((current) => current.filter((r) => r.key !== row.key))}
                  >
                    <X aria-hidden="true" />
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>

          {rows.length < POLL_MAX_OPTIONS ? (
            <Button
              type="button"
              variant="link"
              className="h-auto w-fit p-0 text-highlight"
              onClick={() => {
                setRows((current) => [...current, newRow(nextKey)])
                setNextKey((key) => key + 1)
              }}
            >
              <Plus aria-hidden="true" />
              {t("chat.poll.sheet.add")}
            </Button>
          ) : null}

          {problem || create.isError ? (
            <Alert variant="destructive">
              <AlertDescription>{problem ?? getErrorMessage(create.error)}</AlertDescription>
            </Alert>
          ) : null}

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="ghost"
              onClick={() => handleOpenChange(false)}
            >
              {t("chat.poll.sheet.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={create.isPending}
            >
              {create.isPending ? <Loader2 className="animate-spin" /> : null}
              {t("chat.poll.sheet.submit")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
