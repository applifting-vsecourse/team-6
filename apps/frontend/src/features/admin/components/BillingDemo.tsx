import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/errorMessage"

import { demoAccountsQueryOptions } from "@/features/admin/api/billingDemoApi"
import { EnableDemoForm } from "@/features/admin/components/EnableDemoForm"
import { useDisableBillingDemo } from "@/features/admin/hooks/useBillingDemo"

/** Accounts that see a simulated paywall and subscription, for presentations. A card like the free-month links. */
export function BillingDemo() {
  const { t } = useTranslation()
  const accounts = useQuery(demoAccountsQueryOptions())
  const disable = useDisableBillingDemo()

  return (
    <Card className="gap-0 py-0">
      <div className="flex flex-col gap-3 border-b p-4 md:px-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-h3">{t("admin.demo.title")}</h2>
          <p className="text-small text-muted-foreground">{t("admin.demo.description")}</p>
        </div>
        <EnableDemoForm />
      </div>
      {accounts.isPending ? (
        <Skeleton className="m-4 h-12 md:mx-5" />
      ) : accounts.isError ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-2.5 px-4 py-6 md:px-5"
        >
          <p className="text-muted-foreground">{getErrorMessage(accounts.error)}</p>
          <Button
            variant="outline"
            onClick={() => void accounts.refetch()}
          >
            {t("admin.error.retry")}
          </Button>
        </div>
      ) : accounts.data.length === 0 ? (
        <p className="px-4 py-6 text-muted-foreground md:px-5">{t("admin.demo.empty")}</p>
      ) : (
        <ul className="divide-y">
          {accounts.data.map((account) => (
            <li
              key={account.id}
              className="flex items-center gap-3 px-4 py-3.5 md:px-5"
            >
              <p className="min-w-0 flex-1 truncate font-medium max-md:text-compact">
                {account.email}
              </p>
              <Button
                variant="ghost"
                aria-label={t("admin.demo.disableFor", { email: account.email })}
                disabled={disable.isPending}
                onClick={() => disable.mutate(account.id)}
              >
                {t("admin.demo.disable")}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
