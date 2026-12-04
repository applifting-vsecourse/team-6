import { useTranslation } from "react-i18next"

import type { KvintetPreview } from "@/features/kvintet/api/kvintetPreviewQueryOptions"
import { anonymousSeats, KvintetCover } from "@/features/kvintet/components/KvintetCover"

/** A kvintet in the onboarding preview (Figma "Mini kvintet"): nothing to click, no one named. */
export function MiniKvintet({ kvintet }: { kvintet: KvintetPreview["items"][number] }) {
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
      </div>
    </li>
  )
}

/** The line under a list that shows only the best few of the kvintets it counts. */
export function MoreKvintets({ count }: { count: number }) {
  const { t } = useTranslation()

  return count > 0 ? (
    <p className="text-small text-muted-foreground">{t("onboarding.preview.more", { count })}</p>
  ) : null
}
