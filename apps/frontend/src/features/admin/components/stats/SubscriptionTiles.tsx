import { useId } from "react"
import { useTranslation } from "react-i18next"

import { StatTile } from "@/components/StatTile"
import { formatNumber } from "@/lib/date"

import type { AdminStats } from "@/features/admin/api/adminStatsQueryOptions"

/** `subscriptions` is undefined while the stats load. */
export function SubscriptionTiles({
  subscriptions,
}: {
  subscriptions: AdminStats["subscriptions"] | undefined
}) {
  const { t } = useTranslation()
  const titleId = useId()

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-3.5"
    >
      <h2
        id={titleId}
        className="text-h3"
      >
        {t("admin.subscriptions.title")}
      </h2>
      <div className="grid grid-cols-2 gap-2.5 md:gap-4 lg:grid-cols-4">
        <StatTile
          label={t("admin.subscriptions.paying")}
          value={subscriptions?.paying}
          note={
            subscriptions
              ? t("admin.tiles.thisWeek", { n: formatNumber(subscriptions.payingThisWeek) })
              : undefined
          }
        />
        <StatTile
          label={t("admin.subscriptions.freeMonth")}
          value={subscriptions?.freeMonth}
          note={
            subscriptions
              ? t("admin.subscriptions.fromLinks", {
                  n: formatNumber(subscriptions.freeMonthThisWeek),
                })
              : undefined
          }
        />
        <StatTile
          label={t("admin.subscriptions.students")}
          value={subscriptions?.students}
          note={t("admin.subscriptions.confirmedEmail")}
          isAccent
        />
        <StatTile
          label={t("admin.subscriptions.paymentFailed")}
          value={subscriptions?.paymentFailed}
          note={t("admin.subscriptions.waitingForCard")}
        />
      </div>
    </section>
  )
}
