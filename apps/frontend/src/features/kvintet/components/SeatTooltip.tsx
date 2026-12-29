import type { ReactNode } from "react"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

/**
 * Names a blobatar on hover and on keyboard focus. Without text it is the blobatar itself,
 * untouched. It needs a `TooltipProvider` above it (`KvintetSeats` mounts one).
 */
export function SeatTooltip({ text, children }: { text?: string; children: ReactNode }) {
  if (!text) return children
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* Focusable on purpose: the name must be reachable by keyboard, as in DisabledNavItem. */}
        <span
          role="img"
          aria-label={text}
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          className="block size-full rounded-full"
        >
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent>{text}</TooltipContent>
    </Tooltip>
  )
}
