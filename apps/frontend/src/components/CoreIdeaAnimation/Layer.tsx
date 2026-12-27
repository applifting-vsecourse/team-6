import type { ReactNode } from "react"

/** A blobatar stacked in a seat; CSS fades between the layers (grey, colour, happy). */
export function Layer({ kind, children }: { kind: "g" | "c" | "h" | "u"; children: ReactNode }) {
  return <span className={`ci-${kind}`}>{children}</span>
}
