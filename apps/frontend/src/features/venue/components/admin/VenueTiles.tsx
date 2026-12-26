import { useTranslation } from "react-i18next"

import { StatTile } from "@/components/StatTile"
import { formatNumber } from "@/lib/date"

import type { VenueOverview } from "@/features/venue/api/adminVenueApi"

const money = (amount: number) =>
  formatNumber(amount, {
    style: "currency",
    currency: "CZK",
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: 0,
  })

/** The fee when every active partner pays the same, else undefined. */
const commonFee = ({ venues }: VenueOverview) => {
  const fees = new Set(
    venues.filter(({ status }) => status === "ACTIVE").map(({ monthlyFee }) => monthlyFee),
  )
  const [fee] = fees
  return fees.size === 1 ? (fee ?? undefined) : undefined
}

export function VenueTiles({ overview }: { overview: VenueOverview | undefined }) {
  const { t } = useTranslation()
  const summary = overview?.summary
  const fee = overview && commonFee(overview)

  return (
    <div className="grid grid-cols-2 gap-2.5 md:gap-4 lg:grid-cols-4">
      <StatTile
        label={t("venue.admin.tiles.active")}
        value={summary?.active}
        note={
          summary &&
          t("venue.admin.tiles.inactive", {
            paused: formatNumber(summary.paused),
            ended: formatNumber(summary.ended),
          })
        }
      />
      <StatTile
        label={t("venue.admin.tiles.suggested")}
        value={summary?.suggestedThisMonth}
        note={
          summary &&
          t("venue.admin.tiles.toKvintets", {
            count: summary.kvintetsThisMonth,
            n: formatNumber(summary.kvintetsThisMonth),
          })
        }
      />
      <StatTile
        label={t("venue.admin.tiles.chosen")}
        value={summary?.chosenThisMonth}
        note={
          summary &&
          t("venue.admin.tiles.ofSuggestions", {
            percent: formatNumber(
              summary.suggestedThisMonth ? summary.chosenThisMonth / summary.suggestedThisMonth : 0,
              { style: "percent" },
            ),
          })
        }
        isAccent
      />
      <StatTile
        label={t("venue.admin.tiles.income")}
        value={summary && money(summary.monthlyIncome)}
        note={
          fee
            ? t("venue.admin.tiles.perMonthEach", { fee: money(fee) })
            : t("venue.admin.tiles.perMonth")
        }
      />
    </div>
  )
}
