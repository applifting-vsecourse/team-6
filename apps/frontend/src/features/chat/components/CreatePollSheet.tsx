import { useState } from "react"
import { Loader2, Plus } from "lucide-react"
import { useTranslation } from "react-i18next"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { getErrorMessage } from "@/lib/errorMessage"

import { POLL_MAX_OPTIONS, POLL_MIN_OPTIONS } from "@/features/chat/api/pollApi"
import { PollOptionRow, type PollRow } from "@/features/chat/components/PollOptionRow"
import { useCreatePoll } from "@/features/chat/hooks/usePoll"

const DEFAULT_TIME = "18:00"
const newRow = (key: number): PollRow => ({ key, date: undefined, time: DEFAULT_TIME })
const initialRows = (): PollRow[] => [newRow(1), newRow(2)]

/** The picked day and time on the caller's clock; undefined while either is missing or not a valid HH:MM. */
const toDate = ({ date, time }: PollRow) => {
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
  const { t } = useTranslation()
  const create = useCreatePoll(kvintetId)
  const [rows, setRows] = useState<PollRow[]>(initialRows)
  const [nextKey, setNextKey] = useState(3)
  const [problem, setProblem] = useState<string>()

  const update = (key: number, change: Partial<PollRow>) =>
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
              <PollOptionRow
                key={row.key}
                row={row}
                number={index + 1}
                onChange={(change) => update(row.key, change)}
                // Two are the least a poll needs, so there is nothing to remove until a third is added.
                onRemove={
                  rows.length > POLL_MIN_OPTIONS
                    ? () => setRows((current) => current.filter((r) => r.key !== row.key))
                    : undefined
                }
              />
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
