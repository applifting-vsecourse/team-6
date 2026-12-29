import { happy } from "blobatar/expression"

import { HoverGazeBlobatar } from "@/components/HoverGazeBlobatar"
import { cn } from "@/lib/utils"

// The poster of Figma A1: the five at the café table, as percentages of the 1200 x 675 frame.
const GUESTS = [
  { seed: "jana", left: 44.4, top: 14 },
  { seed: "petr", left: 60.3, top: 30 },
  { seed: "eva", left: 55.6, top: 66 },
  { seed: "ondrej", left: 33.1, top: 66 },
  { seed: "lucie", left: 28.5, top: 30 },
] as const

export function CafeTable() {
  return (
    <>
      <span
        aria-hidden="true"
        className="absolute rounded-full bg-card"
        style={{ left: "23.84%", top: "34.95%", width: "52.31%", height: "34.1%" }}
      />
      {GUESTS.map(({ seed, left, top }) => (
        <span
          key={seed}
          className="absolute w-[11.25%]"
          style={{ left: `${left}%`, top: `${top}%` }}
        >
          <HoverGazeBlobatar
            name={seed}
            expression={happy}
            className={cn("aspect-square size-full")}
          />
        </span>
      ))}
    </>
  )
}
