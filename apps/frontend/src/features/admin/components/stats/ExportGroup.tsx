import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { env } from "@/config/env"

// The CSV files the backend serves under `admin/export/:dataset`.
const EXPORTS = ["feed", "memberships", "kvintets", "users"] as const

/** Plain links: the browser sends the session cookie and the backend answers with a download. */
export function ExportGroup() {
  const { t } = useTranslation()

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-small text-muted-foreground max-md:font-normal md:text-label">
        {t("admin.export.title")}
      </h2>
      <div className="flex flex-col gap-2 md:flex-row md:flex-wrap">
        {EXPORTS.map((dataset) => (
          <Button
            key={dataset}
            variant="outline"
            className="max-md:bg-card"
            asChild
          >
            <a href={`${env.VITE_API_URL}/admin/export/${dataset}`}>
              {t(`admin.export.${dataset}`)}
            </a>
          </Button>
        ))}
      </div>
    </section>
  )
}
