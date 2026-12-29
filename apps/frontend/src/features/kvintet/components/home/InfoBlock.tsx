import type { ReactNode } from "react"

export function InfoBlock({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-2 border-t border-border pt-4">
      <h3 className="text-h3 font-semibold text-foreground">{title}</h3>
      <div className="flex flex-col gap-1.5 text-small text-muted-foreground">{children}</div>
    </section>
  )
}
