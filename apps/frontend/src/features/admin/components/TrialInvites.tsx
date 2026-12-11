import { useId, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { CalendarIcon } from "lucide-react"
import { cs, enUS } from "react-day-picker/locale"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Card } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import { formatCalendarDate, formatNumber } from "@/lib/date"
import { getErrorMessage } from "@/lib/errorMessage"

import {
  trialInviteLink,
  trialInvitesQueryOptions,
  type TrialInvite,
} from "@/features/admin/api/trialInvitesApi"
import { useCreateTrialInvite, useExpireTrialInvite } from "@/features/admin/hooks/useTrialInvites"

// The link works through the whole picked day, in the admin's time zone.
const endOfDay = (day: Date) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate(), 23, 59, 59, 999)

function CreateInviteForm() {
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

function InviteRow({ invite, now }: { invite: TrialInvite; now: number }) {
  const { t } = useTranslation()
  const expire = useExpireTrialInvite()
  const link = trialInviteLink(invite.code)
  const isValid = new Date(invite.expiresAt).getTime() > now
  const date = formatCalendarDate(invite.expiresAt)

  const copy = () =>
    navigator.clipboard.writeText(link).then(
      () => toast.success(t("admin.invites.copied")),
      () => toast.error(t("admin.invites.copyFailed")),
    )

  return (
    <li className="flex flex-col gap-2 px-4 py-3.5 md:flex-row md:items-center md:gap-6 md:px-5">
      <div className="min-w-0 md:flex-1">
        <p className="truncate font-medium max-md:text-compact">{link}</p>
        <p className="text-small text-muted-foreground">
          {isValid ? t("admin.invites.validTo", { date }) : t("admin.invites.expiredOn", { date })}
          {" · "}
          {t("admin.invites.signUps", {
            count: invite.signUps,
            n: formatNumber(invite.signUps),
          })}
        </p>
      </div>
      {isValid ? (
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => void copy()}
          >
            {t("admin.invites.copy")}
          </Button>
          <Button
            variant="ghost"
            disabled={expire.isPending}
            onClick={() => expire.mutate(invite.id)}
          >
            {t("admin.invites.expire")}
          </Button>
        </div>
      ) : null}
    </li>
  )
}

/** Sign-up links for a month free (#256). Card G1 of the admin overview, like the kvintet list. */
export function TrialInvites() {
  const { t } = useTranslation()
  const invites = useQuery(trialInvitesQueryOptions())

  return (
    <Card className="gap-0 py-0">
      <div className="flex flex-col gap-3 border-b p-4 md:px-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-h3">{t("admin.invites.title")}</h2>
          <p className="text-small text-muted-foreground">{t("admin.invites.description")}</p>
        </div>
        <CreateInviteForm />
      </div>
      {invites.isPending ? (
        <Skeleton className="m-4 h-12 md:mx-5" />
      ) : invites.isError ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-2.5 px-4 py-6 md:px-5"
        >
          <p className="text-muted-foreground">{getErrorMessage(invites.error)}</p>
          <Button
            variant="outline"
            onClick={() => void invites.refetch()}
          >
            {t("admin.error.retry")}
          </Button>
        </div>
      ) : invites.data.length === 0 ? (
        <p className="px-4 py-6 text-muted-foreground md:px-5">{t("admin.invites.empty")}</p>
      ) : (
        <ul className="divide-y">
          {invites.data.map((invite) => (
            <InviteRow
              key={invite.id}
              invite={invite}
              // Compared with when the list was read, so an expired link shows as such after the refetch.
              now={invites.dataUpdatedAt}
            />
          ))}
        </ul>
      )}
    </Card>
  )
}
