import type { ReactNode } from "react"
import { happy } from "blobatar/expression"

import { GazeBlobatar } from "@/components/GazeBlobatar"
import { DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

/** The top of the student code dialog: the person's own avatar beside the title. */
export function StudentCodeHeader({
  avatarSeed,
  isHappy = false,
  title,
  children,
}: {
  avatarSeed: string
  isHappy?: boolean
  title: string
  children: ReactNode
}) {
  return (
    <div className="flex items-center gap-3.5">
      <GazeBlobatar
        name={avatarSeed}
        expression={isHappy ? happy : undefined}
        className="size-11 shrink-0 sm:size-13"
      />
      <DialogHeader className="min-w-0 flex-1 gap-1 text-left">
        <DialogTitle className="text-h3 text-foreground sm:text-h2">{title}</DialogTitle>
        <DialogDescription className="text-compact wrap-break-word">{children}</DialogDescription>
      </DialogHeader>
    </div>
  )
}
