import { useId } from "react"
import { useTranslation } from "react-i18next"

import { formatNumber } from "@/lib/date"

import type { KvintetDetails } from "@/features/kvintet/api/kvintetApi"
import { ClampedText } from "@/features/kvintet/components/ClampedText"
import { KvintetCover } from "@/features/kvintet/components/KvintetCover"
import { KvintetDescription } from "@/features/kvintet/components/KvintetDescription"
import { seatSeed, youFirst } from "@/features/kvintet/lib/memberSeats"
import { META_LABEL } from "@/features/kvintet/lib/pageStyles"

/** The cover with the title and, while it is forming, how many seats are taken. */
export function KvintetPageHero({
  kvintet,
  ownSeed,
}: {
  kvintet: KvintetDetails
  ownSeed: string
}) {
  const { t } = useTranslation()
  const titleId = useId()

  return (
    <section
      aria-labelledby={titleId}
      className="overflow-hidden rounded-lg border border-border bg-card"
    >
      <KvintetCover
        cover={kvintet.cover}
        members={youFirst(kvintet.members).map((member, index) =>
          seatSeed(kvintet, member, index, ownSeed),
        )}
        motion="always"
        className="aspect-8/5 w-full"
      />
      <div className="flex flex-col gap-2.5 p-5 lg:px-7">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className={META_LABEL}>{t("kvintet.page.eyebrow")}</p>
            <h1
              id={titleId}
              className="text-h2 font-semibold text-foreground md:text-h1"
            >
              <ClampedText
                text={kvintet.title}
                clamp="line-clamp-3 md:line-clamp-2"
              />
            </h1>
          </div>
          {kvintet.status === "ACTIVE" ? null : (
            <div className="flex shrink-0 items-center gap-2.5 lg:flex-col lg:items-end lg:gap-1.5">
              <p className="rounded-full border border-highlight bg-highlight-soft px-3 py-1.5 text-small text-highlight">
                {t("kvintet.page.forming")}
              </p>
              <p className="text-compact text-muted-foreground">
                {t("kvintet.page.seats", {
                  seats: formatNumber(kvintet.members.length),
                  capacity: formatNumber(kvintet.capacity),
                })}
              </p>
            </div>
          )}
        </div>
        {kvintet.description ? <KvintetDescription text={kvintet.description} /> : null}
      </div>
    </section>
  )
}
