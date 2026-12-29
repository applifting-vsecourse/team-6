import type { ReactNode } from "react"
import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { StateAlert } from "@/components/StateAlert"
import { StatTile } from "@/components/StatTile"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatNumber, formatTime } from "@/lib/date"
import { getErrorMessage } from "@/lib/errorMessage"

import { adminStatsQueryOptions } from "@/features/admin/api/adminStatsQueryOptions"
import { BillingDemo } from "@/features/admin/components/BillingDemo"
import { ExportGroup } from "@/features/admin/components/stats/ExportGroup"
import { Funnel } from "@/features/admin/components/stats/Funnel"
import { KvintetList } from "@/features/admin/components/stats/KvintetList"
import { SubscriptionTiles } from "@/features/admin/components/stats/SubscriptionTiles"
import { TrialInvites } from "@/features/admin/components/TrialInvites"

/** `venues` is the partner venues section, another feature: it shows even when the numbers fail. */
export function AdminStatsPage({ venues }: { venues?: ReactNode }) {
  const { t } = useTranslation()
  const stats = useQuery(adminStatsQueryOptions())
  const users = stats.data?.users
  // No registrations yet: nothing to take a share of.
  const percentOfRegistered = formatNumber(
    users?.registered ? users.onboarded / users.registered : 0,
    { style: "percent" },
  )

  return (
    <div className="mx-auto flex w-full max-w-300 flex-col gap-4 px-4 pt-7 pb-8 md:gap-7 md:py-12">
      <div className="flex items-end justify-between gap-4 md:justify-end">
        <h1 className="text-h1-mobile md:sr-only">{t("nav.admin")}</h1>
        {stats.dataUpdatedAt ? (
          <p className="shrink-0 text-small text-muted-foreground">
            {t("admin.updated", { time: formatTime(stats.dataUpdatedAt) })}
          </p>
        ) : null}
      </div>

      {stats.isError ? (
        <StateAlert
          title={t("admin.error.title")}
          text={getErrorMessage(stats.error)}
        >
          <Button
            variant="outline"
            className="bg-card text-foreground max-sm:w-full"
            onClick={() => void stats.refetch()}
          >
            {t("admin.error.retry")}
          </Button>
        </StateAlert>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2.5 md:gap-4 lg:grid-cols-4">
            <StatTile
              label={t("admin.tiles.registered")}
              value={users?.registered}
              note={
                users
                  ? t("admin.tiles.thisWeek", { n: formatNumber(users.registeredThisWeek) })
                  : undefined
              }
            />
            <StatTile
              label={t("admin.tiles.onboarded")}
              value={users?.onboarded}
              note={
                users ? t("admin.tiles.ofRegistered", { percent: percentOfRegistered }) : undefined
              }
            />
            <StatTile
              label={t("admin.tiles.activeToday")}
              value={users?.activeToday}
              note={t("admin.tiles.signedInToday")}
              isAccent
            />
            <StatTile
              label={t("admin.tiles.inKvintet")}
              value={users?.inKvintet}
              note={
                users
                  ? t("admin.tiles.inStarted", { n: formatNumber(users.inActiveKvintet) })
                  : undefined
              }
            />
          </div>
          <SubscriptionTiles subscriptions={stats.data?.subscriptions} />
        </>
      )}

      {venues}

      {stats.isError ? null : (
        <>
          {users ? (
            <Funnel
              total={users.registered}
              rows={[
                { label: t("admin.funnel.registered"), value: users.registered },
                { label: t("admin.funnel.onboarded"), value: users.onboarded },
                { label: t("admin.funnel.inKvintet"), value: users.inKvintet },
                { label: t("admin.funnel.inActive"), value: users.inActiveKvintet },
              ]}
            />
          ) : (
            <Skeleton className="h-52 w-full rounded-xl" />
          )}
          {stats.data ? (
            <KvintetList
              kvintets={stats.data.kvintets}
              total={stats.data.kvintetsTotal}
            />
          ) : (
            <Skeleton className="h-80 w-full rounded-xl" />
          )}
        </>
      )}

      <TrialInvites />

      <BillingDemo />

      <ExportGroup />
    </div>
  )
}
