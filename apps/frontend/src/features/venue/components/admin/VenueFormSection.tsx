import type { ReactNode } from "react"

import { Card } from "@/components/ui/card"

type VenueFormSectionProps = {
  title: string
  description?: string
  /** Beside the title. */
  badge?: ReactNode
  children: ReactNode
}

export function VenueFormSection({ title, description, badge, children }: VenueFormSectionProps) {
  return (
    <Card className="gap-4 p-4 md:p-6">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-h3 font-semibold">{title}</h2>
          {badge}
        </div>
        {description ? <p className="text-small text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </Card>
  )
}
