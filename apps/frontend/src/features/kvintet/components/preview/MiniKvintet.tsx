import { useTranslation } from "react-i18next"

import { formatNumber } from "@/lib/date"

import type { KvintetPreview } from "@/features/kvintet/api/kvintetPreviewQueryOptions"
import { anonymousSeats, KvintetCover } from "@/features/kvintet/components/KvintetCover"
import { formatSharedPreferences } from "@/features/kvintet/lib/formatPreferences"

/** A kvintet in the onboarding preview (Figma "Mini kvintet"): nothing to click, no one named. */
export function MiniKvintet({ kvintet }: { kvintet: KvintetPreview["items"][number] }) {
  const { t } = useTranslation()
  const seats = t("kvintet.seatCount", {
    filled: formatNumber(kvintet.memberCount),
    total: formatNumber(kvintet.capacity),
  })

  return (
    <li className="flex min-w-0 items-center gap-4">
      <KvintetCover
        cover={kvintet.cover}
        members={anonymousSeats(kvintet.id, kvintet.memberCount)}
        className="h-22 w-33 shrink-0 rounded-sm sm:h-33 sm:w-50"
      />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="line-clamp-2 text-lead font-medium wrap-anywhere text-foreground">
          {kvintet.title}
        </p>
        <p className="text-small text-muted-foreground">
          {[seats, formatSharedPreferences(kvintet, t)].filter(Boolean).join(" · ")}
        </p>
      </div>
    </li>
  )
}
