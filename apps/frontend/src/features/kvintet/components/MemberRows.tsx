import { useTranslation } from "react-i18next"

import { AnonymousBlobatar, Face } from "@/components/AnonymousBlobatar"
import { SeatTooltip } from "@/components/KvintetSeats"
import { TooltipProvider } from "@/components/ui/tooltip"
import { formatList } from "@/lib/date"

import type { KvintetDetails } from "@/features/kvintet/api/kvintetApi"
import { ClampedText } from "@/features/kvintet/components/ClampedText"
import { seatSeed, youFirst } from "@/features/kvintet/lib/memberSeats"
import { roleLabel, useSlugLabel } from "@/features/kvintet/lib/useSlugLabel"

/** Who is in the kvintet, with what each person teaches, wants to learn and is interested in. */
export function MemberRows({ kvintet, ownSeed }: { kvintet: KvintetDetails; ownSeed: string }) {
  const { t } = useTranslation()
  const label = useSlugLabel()
  const isActive = kvintet.status === "ACTIVE"
  const list = (slugs: string[]) => formatList(slugs.map((slug) => label("tags", slug)))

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
          const exchange = [
            member.teachTags.length
              ? t("kvintet.members.teachesLine", { list: list(member.teachTags) })
              : null,
            member.learnTags.length
              ? t("kvintet.members.wantsLine", { list: list(member.learnTags) })
              : null,
          ]
            .filter(Boolean)
            .join(" · ")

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
                  clamp="line-clamp-1"
                  className="text-compact font-medium text-foreground"
                />
                {isActive && name && role ? (
                  <ClampedText
                    text={role}
                    clamp="line-clamp-2"
                    className="text-small text-muted-foreground"
                  />
                ) : null}
                {exchange ? (
                  <ClampedText
                    text={exchange}
                    clamp="line-clamp-2"
                    className="text-small text-muted-foreground"
                  />
                ) : null}
                {member.interestTags.length ? (
                  <ClampedText
                    text={t("kvintet.members.interestsLine", { list: list(member.interestTags) })}
                    clamp="line-clamp-2"
                    className="text-small text-muted-foreground"
                  />
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
    </TooltipProvider>
  )
}
