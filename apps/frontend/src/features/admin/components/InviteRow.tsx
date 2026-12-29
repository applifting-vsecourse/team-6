import { useTranslation } from "react-i18next"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { formatCalendarDate, formatNumber } from "@/lib/date"

import { trialInviteLink, type TrialInvite } from "@/features/admin/api/trialInvitesApi"
import { useExpireTrialInvite } from "@/features/admin/hooks/useTrialInvites"

export function InviteRow({ invite, now }: { invite: TrialInvite; now: number }) {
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
