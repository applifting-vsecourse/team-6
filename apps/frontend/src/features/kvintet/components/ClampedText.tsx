import { useState } from "react"

import { useIsClamped } from "@/lib/useIsClamped"
import { cn } from "@/lib/utils"

type ClampedTextProps = {
  text: string
  /** The line clamp, e.g. `line-clamp-2`. */
  clamp: string
  className?: string
}

/** Text cut to a few lines. Only when something is cut, it can be hovered or tapped for the rest. */
export function ClampedText({ text, clamp, className }: ClampedTextProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const { ref, isClamped } = useIsClamped(text, isExpanded)
  const body = (
    <span
      ref={ref}
      className={cn("wrap-anywhere", isExpanded ? "block" : clamp)}
    >
      {text}
    </span>
  )

  if (!isClamped) return <span className={cn("block min-w-0", className)}>{body}</span>
  return (
    <button
      type="button"
      title={text}
      aria-expanded={isExpanded}
      onClick={() => setIsExpanded((isPrevExpanded) => !isPrevExpanded)}
      className={cn("block w-full min-w-0 cursor-pointer text-left", className)}
    >
      {body}
    </button>
  )
}
