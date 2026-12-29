import { createFileRoute } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { requireAdmin } from "@/app/requireAdmin"
import { Seo } from "@/components/Seo"

import { AdminStatsPage } from "@/features/admin/components/AdminStatsPage"
import { AdminVenues } from "@/features/venue/components/admin/AdminVenues"

export const Route = createFileRoute("/_ProtectedPages/admin")({
  loader: requireAdmin,
  component: AdminRoute,
})

function AdminRoute() {
  const { t } = useTranslation()

  return (
    <>
      <Seo title={t("admin.title")} />
      <AdminStatsPage venues={<AdminVenues />} />
    </>
  )
}
