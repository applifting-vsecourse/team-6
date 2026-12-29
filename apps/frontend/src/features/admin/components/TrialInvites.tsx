import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/errorMessage"

import { trialInvitesQueryOptions } from "@/features/admin/api/trialInvitesApi"
import { CreateInviteForm } from "@/features/admin/components/CreateInviteForm"
import { InviteRow } from "@/features/admin/components/InviteRow"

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
