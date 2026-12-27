import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

export function TabFace({
  icon: Icon,
  label,
  isCurrent,
  badge,
}: {
  icon: LucideIcon
  label: string
  isCurrent: boolean
  badge?: ReactNode
}) {
  return (
    <>
      <span
        className={cn(
          "relative grid h-8 w-14 place-items-center rounded-full",
          isCurrent ? "bg-highlight-soft text-highlight" : "text-muted-foreground",
        )}
      >
        <Icon
          aria-hidden
          className="size-6"
        />
        {badge}
      </span>
      <span
        className={cn(
          "max-w-full truncate",
          isCurrent ? "text-label font-medium text-highlight" : "text-small text-muted-foreground",
        )}
      >
        {label}
      </span>
    </>
  )
}
