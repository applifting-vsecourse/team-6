import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { AnonymousBlobatar, Face, FreeSeat } from "@/components/AnonymousBlobatar"
import { StateAlert } from "@/components/StateAlert"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { env } from "@/config/env"
import { formatNumber, formatTime } from "@/lib/date"
import { getErrorMessage } from "@/lib/errorMessage"
import { useSlugLabel } from "@/lib/useSlugLabel"
import { cn } from "@/lib/utils"

import {
  adminStatsQueryOptions,
  type AdminKvintet,
} from "@/features/admin/api/adminStatsQueryOptions"
import { TrialInvites } from "@/features/admin/components/TrialInvites"

const SEATS = 5
// A forming kvintet can vote to start once it has this many members.
const READY_TO_VOTE = 3
const DAY = 86_400_000
const PAGE_SIZE = 20

type Group = "active" | "canVote" | "waiting"

const groupOf = (kvintet: AdminKvintet): Group =>
  kvintet.status === "ACTIVE" ? "active" : kvintet.members >= READY_TO_VOTE ? "canVote" : "waiting"

const GROUPS: Group[] = ["active", "canVote", "waiting"]

const PILL: Record<Group, string> = {
  active: "bg-highlight text-highlight-foreground",
  canVote: "bg-highlight-soft text-highlight",
  waiting: "bg-muted text-muted-foreground",
}

function Tile({
  label,
  value,
  note,
  isAccent,
}: {
  label: string
  value: number | undefined
  note?: string
  isAccent?: boolean
}) {
  const number = value === undefined ? undefined : formatNumber(value)

  return (
    <Card className="gap-1.5 p-4 md:gap-1 md:p-5">
      <p className="text-label text-muted-foreground max-md:font-medium">{label}</p>
      {number === undefined ? (
        <Skeleton className="h-12 w-16" />
      ) : (
        <p
          className={cn(
            // 4–5 digit numbers need the smaller size to fit a half-width tile on a phone.
            number.length < 5 ? "text-display-mobile" : "text-h1-mobile",
            "max-md:font-semibold md:text-display",
            isAccent && "text-highlight",
          )}
        >
          {number}
        </p>
      )}
      <p className="text-small text-muted-foreground">{note ?? " "}</p>
    </Card>
  )
}

function Funnel({ rows, total }: { rows: { label: string; value: number }[]; total: number }) {
  const { t } = useTranslation()

  return (
    <Card className="gap-3.5 p-5 md:gap-4">
      <h2 className="text-h3">{t("admin.funnel.title")}</h2>
      <ul className="flex flex-col gap-3.5">
        {rows.map((row, i) => (
          <li
            key={row.label}
            className="flex flex-col gap-1 md:grid md:grid-cols-[12.5rem_1fr] md:items-center md:gap-x-4"
          >
            <span className="text-body max-md:text-compact max-md:text-foreground">
              {row.label}
            </span>
            <span className="flex items-center gap-2.5">
              <span
                aria-hidden
                className={cn(
                  "h-3.5 min-w-1.5 rounded-full",
                  i === rows.length - 1 ? "bg-highlight" : "bg-border max-md:bg-input",
                )}
                style={{ width: `${total ? (row.value / total) * 90 : 0}%` }}
              />
              <span className="font-medium whitespace-nowrap max-md:text-compact">
                {formatNumber(row.value)}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function Seats({ kvintet }: { kvintet: AdminKvintet }) {
  const { t } = useTranslation()
  const isActive = kvintet.status === "ACTIVE"

  return (
    <span
      role="img"
      aria-label={t("admin.list.seats", { taken: kvintet.members, total: SEATS })}
      className="flex shrink-0 items-center gap-1 md:gap-1.5"
    >
      {Array.from({ length: SEATS }, (_, seat) => {
        if (seat >= kvintet.members) {
          return (
            <FreeSeat
              key={seat}
              className="size-6.5 max-md:size-5.5"
            />
          )
        }
        // Seeded by kvintet and seat, never by a real person: the page shows no members.
        const props = {
          seed: `${kvintet.id}-${seat}`,
          motion: "hover" as const,
          className: "size-6.5",
        }
        return isActive ? (
          <Face
            key={seat}
            {...props}
          />
        ) : (
          <AnonymousBlobatar
            key={seat}
            {...props}
          />
        )
      })}
    </span>
  )
}

function KvintetRow({ kvintet, now }: { kvintet: AdminKvintet; now: number }) {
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

function KvintetList({ kvintets, total }: { kvintets: AdminKvintet[]; total: number }) {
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

// The CSV files the backend serves under `admin/export/:dataset`.
const EXPORTS = ["feed", "memberships", "kvintets", "users"] as const

/** Plain links: the browser sends the session cookie and the backend answers with a download. */
function ExportGroup() {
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

export function AdminStatsPage() {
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
            <Tile
              label={t("admin.tiles.registered")}
              value={users?.registered}
              note={
                users
                  ? t("admin.tiles.thisWeek", { n: formatNumber(users.registeredThisWeek) })
                  : undefined
              }
            />
            <Tile
              label={t("admin.tiles.onboarded")}
              value={users?.onboarded}
              note={
                users ? t("admin.tiles.ofRegistered", { percent: percentOfRegistered }) : undefined
              }
            />
            <Tile
              label={t("admin.tiles.activeToday")}
              value={users?.activeToday}
              note={t("admin.tiles.signedInToday")}
              isAccent
            />
            <Tile
              label={t("admin.tiles.inKvintet")}
              value={users?.inKvintet}
              note={
                users
                  ? t("admin.tiles.inStarted", { n: formatNumber(users.inActiveKvintet) })
                  : undefined
              }
            />
          </div>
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

      <ExportGroup />
    </div>
  )
}
