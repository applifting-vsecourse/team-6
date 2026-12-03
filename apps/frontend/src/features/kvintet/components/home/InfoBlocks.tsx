import type { ReactNode } from "react"

/** The strip under the hero: up to three small blocks under hairlines, no cards. */
export function InfoBlocks({ children }: { children: ReactNode }) {
  return <div className="grid gap-x-8 gap-y-6 md:grid-cols-3">{children}</div>
}

export function InfoBlock({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-2 border-t border-border pt-4">
      <h3 className="text-h3 font-semibold text-foreground">{title}</h3>
      <div className="flex flex-col gap-1.5 text-small text-muted-foreground">{children}</div>
    </section>
  )
}
