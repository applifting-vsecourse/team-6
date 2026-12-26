import type { ReactNode } from "react"

type WhereToMeetNoteProps = { text: string; action?: ReactNode }

/** The declined and hidden states: one sentence and a way back to the tip. */
export function WhereToMeetNote({ text, action }: WhereToMeetNoteProps) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5">
      <p className="text-compact text-foreground">{text}</p>
      {action}
    </div>
  )
}
