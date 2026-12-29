import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

/** A quiet sky-coloured panel for the hero when there is no cover (an unfinished profile, an error). */
export function HeroPanel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn("grid h-full min-h-48 place-items-center bg-secondary md:min-h-72", className)}
    >
      {children}
    </div>
  )
}
