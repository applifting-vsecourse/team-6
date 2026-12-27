import { cn } from "@/lib/utils"

/** A seat nobody has taken: a dashed circle, decorative. */
export function FreeSeat({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        // Figma: a 1.5px dashed ring in the strong line colour.
        "block size-8 shrink-0 rounded-full border-[1.5px] border-dashed border-input",
        className,
      )}
    />
  )
}
