import type { ReactNode } from "react"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const TONES = {
  highlight: "bg-highlight-soft text-highlight",
  ok: "bg-ok-soft text-ok",
  muted: "bg-secondary text-muted-foreground",
  destructive: "bg-destructive-soft text-destructive",
}

type VenuePillProps = { tone: keyof typeof TONES; children: ReactNode }

export function VenuePill({ tone, children }: VenuePillProps) {
  return (
    <Badge
      variant="secondary"
      className={cn("px-2.5 py-0.75 text-small font-normal", TONES[tone])}
    >
      {children}
    </Badge>
  )
}
