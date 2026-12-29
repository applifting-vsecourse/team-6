import { useTranslation } from "react-i18next"

import { useSlugLabel } from "@/lib/useSlugLabel"
import { cn } from "@/lib/utils"

import type { AdminKvintet } from "@/features/admin/api/adminStatsQueryOptions"
import { Seats } from "@/features/admin/components/stats/Seats"
import { groupOf, type Group } from "@/features/admin/lib/kvintetGroup"

const DAY = 86_400_000

const PILL: Record<Group, string> = {
  active: "bg-highlight text-highlight-foreground",
  canVote: "bg-highlight-soft text-highlight",
  waiting: "bg-muted text-muted-foreground",
}

export function KvintetRow({ kvintet, now }: { kvintet: AdminKvintet; now: number }) {
  const { t } = useTranslation()
  const label = useSlugLabel()
  const group = groupOf(kvintet)
  const days = Math.max(0, Math.floor((now - new Date(kvintet.createdAt).getTime()) / DAY))

  return (
    <li
      data-group={group}
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 py-3.5 md:flex md:gap-6 md:px-5"
    >
      <div className="col-span-2 min-w-0 md:flex-1">
        <p className="truncate font-medium max-md:text-compact">{kvintet.title}</p>
        <p className="truncate text-small text-muted-foreground">
          {kvintet.category ? label("categories", kvintet.category) : null}
        </p>
      </div>
      <Seats kvintet={kvintet} />
      {/* On a phone the age sits beside the seats and the pill takes its own line. */}
      <div className="contents md:flex md:w-64 md:items-center md:justify-end md:gap-3">
        <span className="justify-self-end text-small text-muted-foreground">
          {days === 0 ? t("admin.list.today") : t("admin.list.age", { count: days })}
        </span>
        <span
          className={cn(
            "col-span-2 justify-self-start rounded-full px-2.5 py-1 text-small",
            PILL[group],
          )}
        >
          {t(`admin.list.status.${group}`)}
        </span>
      </div>
    </li>
  )
}
