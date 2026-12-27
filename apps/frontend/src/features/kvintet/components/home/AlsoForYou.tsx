import { useTranslation } from "react-i18next"

import { formatNumber } from "@/lib/date"

import type { FeedKvintet } from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { FeedKvintetCover } from "@/features/kvintet/components/FeedKvintetCover"
import { KvintetDetailsDialog } from "@/features/kvintet/components/KvintetDetailsDialog"
import { formatSharedPreferences } from "@/features/kvintet/lib/formatPreferences"

type AlsoForYouProps = {
  /** The 2nd and 3rd best matches. */
  items: FeedKvintet[]
  joiningId: string | null
  onJoin: (kvintetId: string) => void
}

/** Two smaller horizontal cards under the hero (Figma H2). Joining is in the details view. */
export function AlsoForYou({ items, joiningId, onJoin }: AlsoForYouProps) {
  const { t } = useTranslation()

  return (
    <section className="flex flex-col gap-7">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-h2 font-semibold text-foreground">{t("overview.alsoForYou.title")}</h2>
        <p className="text-small text-muted-foreground">{t("overview.alsoForYou.subtitle")}</p>
      </div>
      <ul className="grid gap-6 xl:grid-cols-2">
        {items.map((kvintet) => (
          // Figma: 132 px tall with a 200 px cover; taller only if the text needs it.
          <li
            key={kvintet.id}
            className="flex min-h-33 min-w-0 overflow-hidden rounded-lg border border-border bg-card"
          >
            <FeedKvintetCover
              kvintet={kvintet}
              motion="hover"
              className="hidden w-50 shrink-0 sm:block"
            />
            <div className="flex min-w-0 flex-1 items-center gap-4 px-4.5 py-3.5">
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex items-center gap-3">
                  <h3 className="line-clamp-2 min-w-0 flex-1 text-h3 font-semibold wrap-anywhere text-foreground">
                    {kvintet.title}
                  </h3>
                  <span className="shrink-0 font-mono text-meta tracking-meta text-muted-foreground">
                    {t("kvintet.seatCount", {
                      filled: formatNumber(kvintet.members.length),
                      total: formatNumber(kvintet.capacity),
                    })}
                  </span>
                </div>
                <p className="truncate text-small text-muted-foreground">
                  {formatSharedPreferences(kvintet, t) || t("kvintet.preferences.nothingShared")}
                </p>
              </div>
              <KvintetDetailsDialog
                kvintet={kvintet}
                isJoining={joiningId === kvintet.id}
                isDisabled={Boolean(joiningId)}
                onJoin={onJoin}
                triggerLabel={t("kvintet.details.open")}
                triggerClassName="h-10.5 shrink-0"
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
