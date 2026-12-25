import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { formatNumber } from "@/lib/date"

import type { AdminKvintet } from "@/features/admin/api/adminStatsQueryOptions"
import { KvintetRow } from "@/features/admin/components/stats/KvintetRow"
import { groupOf, GROUPS, type Group } from "@/features/admin/lib/kvintetGroup"

const PAGE_SIZE = 20

export function KvintetList({ kvintets, total }: { kvintets: AdminKvintet[]; total: number }) {
  const { t } = useTranslation()
  const [now] = useState(() => Date.now())
  const [filter, setFilter] = useState<Group | "all">("all")
  const [page, setPage] = useState(0)
  const counts = (group: Group) => kvintets.filter((k) => groupOf(k) === group).length
  const filtered = filter === "all" ? kvintets : kvintets.filter((k) => groupOf(k) === filter)
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  // The list can shrink under a refetch: never sit past the last page.
  const current = Math.min(page, pages - 1)
  const shown = filtered.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)

  return (
    <Card className="gap-0 py-0">
      <div className="flex flex-col gap-3 border-b p-4 md:flex-row md:items-center md:justify-between md:px-5">
        <h2 className="text-h3">{t("admin.list.title")}</h2>
        <ToggleGroup
          type="single"
          variant="outline"
          spacing={2}
          value={filter}
          aria-label={t("admin.list.filter")}
          className="flex-wrap max-md:gap-1"
          // Radix reports "" when the pressed chip is clicked again: stay on it.
          onValueChange={(value) => {
            if (!value) return
            setFilter(value as Group | "all")
            setPage(0)
          }}
        >
          {(["all", ...GROUPS] as const).map((value) => (
            <ToggleGroupItem
              key={value}
              value={value}
              className="rounded-full data-[state=on]:border-highlight data-[state=on]:bg-highlight-soft data-[state=on]:text-highlight max-md:h-8 max-md:text-small max-md:font-normal"
            >
              {t(`admin.list.filters.${value}`, {
                n: formatNumber(value === "all" ? kvintets.length : counts(value)),
              })}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      {total > kvintets.length ? (
        <p className="border-b px-4 py-3 text-small text-muted-foreground md:px-5">
          {t("admin.list.truncated", {
            shown: formatNumber(kvintets.length),
            total: formatNumber(total),
          })}
        </p>
      ) : null}
      {shown.length === 0 ? (
        <p className="px-4 py-6 text-muted-foreground md:px-5">{t("admin.list.empty")}</p>
      ) : (
        <ul className="divide-y">
          {shown.map((kvintet) => (
            <KvintetRow
              key={kvintet.id}
              kvintet={kvintet}
              now={now}
            />
          ))}
        </ul>
      )}
      {pages > 1 ? (
        <nav
          aria-label={t("admin.list.pagination.label")}
          className="flex items-center justify-between gap-3 border-t px-4 py-3 md:px-5"
        >
          <Button
            variant="outline"
            disabled={current === 0}
            onClick={() => setPage(current - 1)}
          >
            {t("admin.list.pagination.previous")}
          </Button>
          <span className="text-small text-muted-foreground">
            {t("admin.list.pagination.page", { page: current + 1, pages })}
          </span>
          <Button
            variant="outline"
            disabled={current === pages - 1}
            onClick={() => setPage(current + 1)}
          >
            {t("admin.list.pagination.next")}
          </Button>
        </nav>
      ) : null}
    </Card>
  )
}
