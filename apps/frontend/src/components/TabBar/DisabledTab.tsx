import { useId } from "react"
import type { LucideIcon } from "lucide-react"
import { toast } from "sonner"

import { cn } from "@/lib/utils"

import { TAB_CLASS } from "./tab"
import { TabFace } from "./TabFace"

/** A tooltip does not open on a tap, so the reason is a toast, and a description for readers. */
export function DisabledTab({
  icon,
  label,
  reason,
}: {
  icon: LucideIcon
  label: string
  reason: string
}) {
  const reasonId = useId()

  return (
    <>
      <button
        type="button"
        aria-disabled="true"
        aria-describedby={reasonId}
        onClick={() => toast.info(reason, { id: "tab-disabled" })}
        className={cn(TAB_CLASS, "opacity-60")}
      >
        <TabFace
          icon={icon}
          label={label}
          isCurrent={false}
        />
      </button>
      <span
        id={reasonId}
        className="sr-only"
      >
        {reason}
      </span>
    </>
  )
}
