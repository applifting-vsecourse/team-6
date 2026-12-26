import type { ReactNode } from "react"

type WhereToMeetCardProps = {
  title: string
  /** When the meeting is; the hidden state shows none. */
  date?: string
  children: ReactNode
}

/** The frame every "Where to meet" state shares (Figma B, states A–E). */
export function WhereToMeetCard({ title, date, children }: WhereToMeetCardProps) {
  return (
    <section className="flex flex-col gap-3.5 rounded-lg border border-border bg-card p-5 md:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="font-mono text-meta font-medium tracking-meta text-muted-foreground uppercase">
          {title}
        </h2>
        {date ? <p className="text-small text-muted-foreground">{date}</p> : null}
      </div>
      {children}
    </section>
  )
}
