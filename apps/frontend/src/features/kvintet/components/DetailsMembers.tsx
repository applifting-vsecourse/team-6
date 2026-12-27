import { useTranslation } from "react-i18next"

import { AnonymousBlobatar } from "@/components/AnonymousBlobatar"
import { FreeSeat } from "@/components/FreeSeat"

import type { FeedKvintet } from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { ClampedText } from "@/features/kvintet/components/ClampedText"
import { MemberTags } from "@/features/kvintet/components/MemberTags"
import { META_LABEL } from "@/features/kvintet/lib/pageStyles"
import { roleLabel, useSlugLabel } from "@/features/kvintet/lib/useSlugLabel"

/** Who is in, role and topics but no names, and the free seats. */
export function DetailsMembers({ kvintet }: { kvintet: FeedKvintet }) {
  const { t } = useTranslation()
  const label = useSlugLabel()
  const freeSeats = Math.max(kvintet.capacity - kvintet.members.length, 0)

  return (
    <section className="flex min-w-0 flex-col">
      <h3 className={META_LABEL}>{t("kvintet.details.whoIsIn")}</h3>
      {/* The feed never carries a name, so the faces are grey and seeded by the seat. */}
      <ul className="flex flex-col">
        {kvintet.members.map((member, index) => (
          <li
            key={index}
            className="flex gap-3 border-b border-border py-3.5"
          >
            <AnonymousBlobatar
              seed={`${kvintet.id}-seat-${index}`}
              motion="hover"
              className="size-11 shrink-0"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              {/* Up to twenty roles: two lines, tap for the rest. */}
              <ClampedText
                text={member.position ? roleLabel(member.position, label) : t("kvintet.member")}
                clamp="line-clamp-2"
                className="text-compact font-medium text-foreground"
              />
              <MemberTags
                teach={member.teach}
                learn={member.learn}
                interests={member.interests}
              />
            </div>
          </li>
        ))}
      </ul>
      {freeSeats ? (
        <div className="flex items-center gap-3 pt-2.5">
          {Array.from({ length: freeSeats }, (_, index) => (
            <FreeSeat key={index} />
          ))}
          <span className="text-small text-muted-foreground">
            {t("kvintet.freeSeats", { count: freeSeats })}
          </span>
        </div>
      ) : null}
    </section>
  )
}
