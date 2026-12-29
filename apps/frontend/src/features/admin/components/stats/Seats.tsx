import { useTranslation } from "react-i18next"

import { AnonymousBlobatar } from "@/components/AnonymousBlobatar"
import { Face } from "@/components/Face"
import { FreeSeat } from "@/components/FreeSeat"

import type { AdminKvintet } from "@/features/admin/api/adminStatsQueryOptions"

const SEATS = 5

export function Seats({ kvintet }: { kvintet: AdminKvintet }) {
  const { t } = useTranslation()
  const isActive = kvintet.status === "ACTIVE"

  return (
    <span
      role="img"
      aria-label={t("admin.list.seats", { taken: kvintet.members, total: SEATS })}
      className="flex shrink-0 items-center gap-1 md:gap-1.5"
    >
      {Array.from({ length: SEATS }, (_, seat) => {
        if (seat >= kvintet.members) {
          return (
            <FreeSeat
              key={seat}
              className="size-6.5 max-md:size-5.5"
            />
          )
        }
        // Seeded by kvintet and seat, never by a real person: the page shows no members.
        const props = {
          seed: `${kvintet.id}-${seat}`,
          motion: "hover" as const,
          className: "size-6.5",
        }
        return isActive ? (
          <Face
            key={seat}
            {...props}
          />
        ) : (
          <AnonymousBlobatar
            key={seat}
            {...props}
          />
        )
      })}
    </span>
  )
}
