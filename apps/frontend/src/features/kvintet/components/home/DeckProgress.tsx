import { useTranslation } from "react-i18next"

import { formatNumber } from "@/lib/date"

/** Which card of the deck you are on, in words and as a bar. */
export function DeckProgress({ index, total }: { index: number; total: number }) {
  const { t } = useTranslation()
  const counter =
    index >= total
      ? t("overview.deck.counterDone", { total: formatNumber(total) })
      : t("overview.deck.counter", { current: formatNumber(index + 1), total: formatNumber(total) })

  return (
    <>
      <p
        aria-live="polite"
        className="font-mono text-meta tracking-meta text-muted-foreground uppercase"
      >
        {counter}
      </p>
      <div
        role="progressbar"
        aria-label={counter}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={Math.min(index + 1, total)}
        className="h-1.5 overflow-hidden rounded-full bg-accent"
      >
        <div
          className="h-full rounded-full bg-highlight transition-[width]"
          style={{ width: `${(Math.min(index + 1, total) / total) * 100}%` }}
        />
      </div>
    </>
  )
}
