import type { ReactNode } from "react"

/** The strip under the hero: up to three small blocks under hairlines, no cards. */
export function InfoBlocks({ children }: { children: ReactNode }) {
  return <div className="grid gap-x-8 gap-y-6 md:grid-cols-3">{children}</div>
}
