import { useTranslation } from "react-i18next"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { formatMonth, formatNumber } from "@/lib/date"

import type { VenueDetail } from "@/features/venue/api/adminVenueApi"
import { parseDay } from "@/features/venue/lib/day"

/** This month's numbers, ready to paste into an e-mail to the partner. */
export function VenueReport({ venue }: { venue: VenueDetail }) {
  const { t } = useTranslation()
  const { suggested, chosen, discountsShown } = venue.monthNumbers
  const month = formatMonth(parseDay(`${venue.month}-01`))
  const rows = [
    { label: t("venue.report.suggested"), value: formatNumber(suggested) },
    { label: t("venue.report.chosen"), value: formatNumber(chosen) },
    { label: t("venue.report.discountsShown"), value: formatNumber(discountsShown) },
  ]

  const copy = () => {
    const report = [
      t("venue.report.copyTitle", { name: venue.name, month }),
      ...rows.map(({ label, value }) => `${label}: ${value}`),
    ].join("\n")
    navigator.clipboard.writeText(report).then(
      () => toast.success(t("venue.report.copied")),
      () => toast.error(t("venue.report.copyFailed")),
    )
  }

  return (
    <Card className="gap-3 p-4.5">
      <h2 className="font-mono text-meta tracking-meta text-muted-foreground uppercase">
        {t("venue.report.title", { month })}
      </h2>
      <dl className="grid grid-cols-3 gap-2">
        {rows.map(({ label, value }) => (
          <div
            key={label}
            className="flex flex-col-reverse justify-end"
          >
            <dt className="text-small text-muted-foreground">{label}</dt>
            <dd className="text-h2 font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <Button
        type="button"
        variant="outline"
        className="self-start"
        onClick={copy}
      >
        {t("venue.report.copy")}
      </Button>
      <p className="text-small text-muted-foreground">{t("venue.report.privacy")}</p>
    </Card>
  )
}
