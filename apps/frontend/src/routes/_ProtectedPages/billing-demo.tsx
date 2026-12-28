import { createFileRoute, redirect } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { Seo } from "@/components/Seo"

import { billingStatusQueryOptions } from "@/features/billing/api/billingApi"
import { BillingDemoPage } from "@/features/billing/components/BillingDemoPage"
import { ownPath } from "@/features/billing/lib/ownPath"

export const Route = createFileRoute("/_ProtectedPages/billing-demo")({
  validateSearch: (search: Record<string, unknown>) => ({ returnTo: ownPath(search.returnTo) }),
  loader: async ({ context }) => {
    const status = await context.queryClient.fetchQuery({
      ...billingStatusQueryOptions(),
      staleTime: 0,
    })
    if (!status.demo) throw redirect({ to: "/profile" })
    return status
  },
  component: BillingDemoRoute,
})

function BillingDemoRoute() {
  const { t } = useTranslation()
  const { returnTo } = Route.useSearch()

  return (
    <>
      <Seo title={t("billing.demo.badge")} />
      <BillingDemoPage
        status={Route.useLoaderData()}
        returnTo={returnTo}
      />
    </>
  )
}
