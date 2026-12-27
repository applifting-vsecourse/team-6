import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"

type DeckFooterProps = {
  isFirst: boolean
  onPrevious: () => void
  onNext: () => void
  onStartOwn: () => void
}

/** Under the deck: the hint, the buttons that do what a swipe does, and starting your own. */
export function DeckFooter({ isFirst, onPrevious, onNext, onStartOwn }: DeckFooterProps) {
  const { t } = useTranslation()

  return (
    <>
      <p className="text-center text-small text-muted-foreground">{t("overview.deck.hint")}</p>
      {/* Same destination as the swipes, for keyboard and screen reader users. */}
      <div className="sr-only focus-within:not-sr-only focus-within:flex focus-within:gap-3">
        <Button
          variant="ghost"
          size="sm"
          disabled={isFirst}
          onClick={onPrevious}
        >
          {t("overview.deck.previous")}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={onNext}
        >
          {t("overview.deck.next")}
        </Button>
      </div>
      <section className="flex flex-col gap-2.5 border-t border-border pt-4">
        <p className="text-h3 font-semibold text-foreground">{t("overview.deck.nothingCaught")}</p>
        <p className="text-small text-muted-foreground">{t("overview.deck.startOwnHint")}</p>
        <Button
          variant="outline"
          onClick={onStartOwn}
        >
          {t("overview.noKvintet.startOwn")}
        </Button>
      </section>
    </>
  )
}
