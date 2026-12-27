import type { CSSProperties } from "react"

import { cn } from "@/lib/utils"

type CornerShapeProps = {
  d: string[]
  w: number
  h: number
  className: string
  style: CSSProperties
}

// `w` and `h` are Figma px at 1440 wide; `--s` scales the big blobs down to phone size (Figma M-frames).
export function CornerShape({ d, w, h, className, style }: CornerShapeProps) {
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className={cn("absolute", className)}
      style={{ width: `calc(${w}px * var(--s))`, height: `calc(${h}px * var(--s))`, ...style }}
    >
      {d.map((p) => (
        <path
          key={p}
          d={p}
          fill="currentColor"
        />
      ))}
    </svg>
  )
}
