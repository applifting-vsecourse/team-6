import { cn } from "@/lib/utils"

type VoteBarProps = {
  /** What the bar counts, for a screen reader. */
  label: string
  voted: number
  total: number
}

/** One segment per person, filled for each who counts. */
export function VoteBar({ label, voted, total }: VoteBarProps) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={voted}
      className="flex w-full gap-1.5"
    >
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          className={cn("h-1.5 flex-1 rounded-full", index < voted ? "bg-highlight" : "bg-accent")}
        />
      ))}
    </div>
  )
}
