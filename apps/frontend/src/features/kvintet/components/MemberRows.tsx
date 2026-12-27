import { useTranslation } from "react-i18next"

import { AnonymousBlobatar } from "@/components/AnonymousBlobatar"
import { Face } from "@/components/Face"
import { TooltipProvider } from "@/components/ui/tooltip"

import type { KvintetDetails } from "@/features/kvintet/api/kvintetApi"
import { ClampedText } from "@/features/kvintet/components/ClampedText"
import { MemberTags } from "@/features/kvintet/components/MemberTags"
import { SeatTooltip } from "@/features/kvintet/components/SeatTooltip"
import { seatSeed, youFirst } from "@/features/kvintet/lib/memberSeats"
import { roleLabel, useSlugLabel } from "@/features/kvintet/lib/useSlugLabel"

/** Who is in the kvintet, with what each person teaches, wants to learn and is interested in. */
export function MemberRows({ kvintet, ownSeed }: { kvintet: KvintetDetails; ownSeed: string }) {
  const { t } = useTranslation()
  const label = useSlugLabel()
  const isActive = kvintet.status === "ACTIVE"

  return (
    <TooltipProvider>
      <ul className="flex flex-col divide-y divide-border">
        {youFirst(kvintet.members).map((member, index) => {
          const {
            seed,
            anonymous: isAnonymous,
            tooltip,
          } = seatSeed(kvintet, member, index, ownSeed)
          const role = member.role ? roleLabel(member.role, label) : null
          const name = member.name?.trim() ? member.name : null
          // Names are hidden while the kvintet forms, so the role leads; once it is active the name does.
          const title =
            (isActive ? (name ?? role) : (role ?? name)) ?? t("kvintet.members.openSeat")
          return (
            <li
              key={member.userId}
              className="flex items-start gap-3 py-3 last:pb-0"
            >
              <span className="size-10 shrink-0">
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
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <ClampedText
                  text={`${title}${member.isCurrentUser ? ` ${t("kvintet.members.you")}` : ""}`}
                  // While forming the title is the role, and a member may have up to twenty.
                  clamp={isActive ? "line-clamp-1" : "line-clamp-2"}
                  className="text-compact font-medium text-foreground"
                />
                {isActive && name && role ? (
                  <ClampedText
                    text={role}
                    clamp="line-clamp-2"
                    className="text-small text-muted-foreground"
                  />
                ) : null}
                <MemberTags
                  teach={member.teachTags}
                  learn={member.learnTags}
                  interests={member.interestTags}
                  className="pt-2.5"
                  hasSideLabels
                />
              </div>
            </li>
          )
        })}
      </ul>
    </TooltipProvider>
  )
}
