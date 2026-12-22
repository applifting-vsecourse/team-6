import { useTranslation } from "react-i18next"

import { Card } from "@/components/ui/card"
import { formatNumber } from "@/lib/date"
import { cn } from "@/lib/utils"

export function Funnel({
  rows,
  total,
}: {
  rows: { label: string; value: number }[]
  total: number
}) {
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
