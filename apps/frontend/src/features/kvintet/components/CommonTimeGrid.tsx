import { Check } from "lucide-react"
import { useTranslation } from "react-i18next"

import { formatNumber } from "@/lib/date"
import { cn } from "@/lib/utils"

import type { CommonPreferences } from "@/features/kvintet/api/kvintetApi"
import { commonTimeGrid, GRID_DAYS, GRID_PARTS } from "@/features/kvintet/lib/commonTimeGrid"
import { formatSharedPreferences } from "@/features/kvintet/lib/formatPreferences"

type CommonTimeGridProps = {
  prefs: CommonPreferences
  /** How many members the overlap holds for. */
  peopleCount: number
  /** Leave the heading out where the page already titles the block (Home). */
  hasHeader?: boolean
  /** The group may still change (a forming kvintet that cannot vote yet). */
  isSoFar?: boolean
}

const metaLabel = "font-mono text-meta tracking-meta text-muted-foreground uppercase"

/** When everyone can meet (Figma "Common time"): days down, parts of the day across. */
export function CommonTimeGrid({
  prefs,
  peopleCount,
  hasHeader = true,
  isSoFar = false,
}: CommonTimeGridProps) {
  const { t } = useTranslation()
  const cells = commonTimeGrid(prefs)
  const summary = formatSharedPreferences(
    { commonAvailability: prefs, meetingFrequency: prefs.meetingFrequency },
    t,
  )
  const name = (key: (typeof GRID_DAYS)[number] | (typeof GRID_PARTS)[number]) =>
    String(t(`kvintet.preferences.${key}`))

  return (
    <div className="flex flex-col gap-3">
      {hasHeader ? (
        <div className="flex items-baseline justify-between gap-3">
          <h3 className={metaLabel}>{t("overview.blocks.commonTime")}</h3>
          <p className="text-small text-muted-foreground">
            {isSoFar
              ? t("overview.blocks.commonTimeSoFar", { count: peopleCount })
              : t("overview.blocks.commonTimeFor", { count: formatNumber(peopleCount) })}
          </p>
        </div>
      ) : null}
      <table className="w-full table-fixed border-separate border-spacing-1.5 text-small">
        <thead>
          <tr>
            <td className="w-1/4" />
            {GRID_PARTS.map((part) => (
              <th
                key={part}
                scope="col"
                className="truncate font-normal text-muted-foreground"
              >
                {name(part)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {GRID_DAYS.map((day) => (
            <tr key={day}>
              <th
                scope="row"
                className="truncate text-left font-normal text-foreground"
              >
                {name(day)}
              </th>
              {cells
                .filter((cell) => cell.day === day)
                .map((cell) => (
                  <td
                    key={cell.part}
                    data-common={cell.isCommon}
                    className={cn(
                      "h-8 rounded-md border text-center align-middle",
                      cell.isCommon
                        ? "border-highlight bg-highlight-soft text-highlight"
                        : "border-border bg-card",
                    )}
                  >
                    {cell.isCommon ? (
                      <>
                        <Check
                          aria-hidden
                          className="mx-auto size-3.5"
                        />
                        <span className="sr-only">{`${name(cell.part)}, ${name(cell.day)}`}</span>
                      </>
                    ) : null}
                  </td>
                ))}
            </tr>
          ))}
        </tbody>
      </table>
      {summary ? (
        <p
          data-testid="common-time-summary"
          className="text-compact font-medium text-foreground"
        >
          {summary}
        </p>
      ) : null}
    </div>
  )
}
