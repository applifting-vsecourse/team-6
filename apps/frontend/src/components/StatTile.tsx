import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { formatNumber } from "@/lib/date"
import { cn } from "@/lib/utils"

export function StatTile({
  label,
  value,
  note,
  isAccent,
}: {
  label: string
  /** Undefined while loading; a string is already formatted, such as an amount of money. */
  value: number | string | undefined
  note?: string
  isAccent?: boolean
}) {
  const number = typeof value === "number" ? formatNumber(value) : value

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
