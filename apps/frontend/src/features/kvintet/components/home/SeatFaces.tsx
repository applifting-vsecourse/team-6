import { AnonymousBlobatar } from "@/components/AnonymousBlobatar"
import { Face } from "@/components/Face"
import { FreeSeat } from "@/components/FreeSeat"
import { TooltipProvider } from "@/components/ui/tooltip"

import type { KvintetDetails } from "@/features/kvintet/api/kvintetApi"
import { SeatTooltip } from "@/features/kvintet/components/SeatTooltip"
import { seatSeed, youFirst } from "@/features/kvintet/lib/memberSeats"

/**
 * Who is in as a row of small faces, you first, free seats as dashed rings. The name shows on
 * hover where the server sends one (yours, or everyone's once the kvintet is active).
 */
export function SeatFaces({
  kvintet,
  ownSeed,
  hasFreeSeats = false,
}: {
  kvintet: KvintetDetails
  ownSeed: string
  hasFreeSeats?: boolean
}) {
  const free = hasFreeSeats ? Math.max(kvintet.capacity - kvintet.members.length, 0) : 0

  return (
    <TooltipProvider>
      <ul className="flex flex-wrap gap-2.5">
        {youFirst(kvintet.members).map((member, index) => {
          const {
            seed,
            anonymous: isAnonymous,
            tooltip,
          } = seatSeed(kvintet, member, index, ownSeed)
          return (
            <li
              key={member.userId}
              className="size-8"
            >
              <SeatTooltip text={tooltip}>
                {isAnonymous ? (
                  <AnonymousBlobatar
                    seed={seed}
                    motion="hover"
                    className="size-full"
                  />
                ) : (
                  <Face
                    seed={seed}
                    motion="hover"
                    className="size-full"
                  />
                )}
              </SeatTooltip>
            </li>
          )
        })}
        {Array.from({ length: free }, (_, index) => (
          <li key={`free-${index}`}>
            <FreeSeat />
          </li>
        ))}
      </ul>
    </TooltipProvider>
  )
}
