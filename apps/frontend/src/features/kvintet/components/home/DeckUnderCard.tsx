import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import type { FeedKvintet } from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { DECK_CARD, DeckCardContent } from "@/features/kvintet/components/home/DeckCardContent"

/** What a drag uncovers: another card, or the end of the deck when there is none. */
export function DeckUnderCard({ kvintet, total }: { kvintet?: FeedKvintet; total: number }) {
  const { t } = useTranslation()

  return (
    <div
      aria-hidden
      inert
      data-under-card
      className={cn("absolute inset-x-0 top-0 bottom-2 flex flex-col gap-3 pb-4.5", DECK_CARD)}
    >
      {kvintet ? (
        <DeckCardContent
          kvintet={kvintet}
          action={<Button className="w-full">{t("kvintet.details.open")}</Button>}
        />
      ) : (
        <div className="flex flex-col gap-3.5 p-5">
          <p className="text-h2 font-semibold text-foreground">{t("overview.deck.endTitle")}</p>
          <p className="text-compact text-muted-foreground">
            {t("overview.deck.endText", { count: total })}
          </p>
        </div>
      )}
    </div>
  )
}
