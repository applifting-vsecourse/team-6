import { useId, type ReactNode, type Ref } from "react"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const TONES = {
  highlight: "bg-highlight-soft text-highlight",
  ok: "bg-ok-soft text-ok",
  muted: "bg-secondary text-muted-foreground",
  destructive: "bg-destructive-soft text-destructive",
}

export type StatusPill = { tone: keyof typeof TONES; label: string }

type StatusCardProps = {
  title: string
  /** Lets a dialog return the focus to the title once the control that opened it is gone. */
  titleRef?: Ref<HTMLHeadingElement>
  pill?: StatusPill
  isDestructive?: boolean
  children: ReactNode
}

/** A profile section about a status, with a pill beside its title (Figma B1). */
export function StatusCard({ title, titleRef, pill, isDestructive, children }: StatusCardProps) {
  const titleId = useId()

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "flex flex-col items-start gap-3 rounded-lg p-5",
        isDestructive ? "bg-destructive-soft" : "border border-border bg-card",
      )}
    >
      <div className="flex w-full items-center gap-3">
        <h2
          ref={titleRef}
          id={titleId}
          tabIndex={titleRef ? -1 : undefined}
          className="min-w-0 flex-1 text-h3 font-semibold text-foreground"
        >
          {title}
        </h2>
        {pill ? (
          <Badge
            variant="secondary"
            className={cn("border-0 px-2.5 py-1 text-small font-normal", TONES[pill.tone])}
          >
            {pill.label}
          </Badge>
        ) : null}
      </div>
      {children}
    </section>
  )
}
