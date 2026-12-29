import type { RefObject } from "react"
import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Button } from "@/components/ui/button"

type DeckEndCardProps = {
  headingRef: RefObject<HTMLHeadingElement | null>
  total: number
  onStartOwn: () => void
  onAgain: () => void
}

/** The card after the last kvintet: start your own, see the feed or go round again. */
export function DeckEndCard({ headingRef, total, onStartOwn, onAgain }: DeckEndCardProps) {
  const { t } = useTranslation()

  return (
    <section
      data-deck-front
      className="relative z-10 flex flex-col gap-3.5 rounded-lg border border-border bg-card p-5"
    >
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="text-h2 font-semibold text-foreground outline-none"
      >
        {t("overview.deck.endTitle")}
      </h2>
      <p className="text-compact text-muted-foreground">
        {t("overview.deck.endText", { count: total })}
      </p>
      <Button onClick={onStartOwn}>{t("overview.noKvintet.startOwn")}</Button>
      <Button
        variant="outline"
        asChild
      >
        <Link to={ROUTES.kvintetFeed}>{t("overview.topThree.feed")}</Link>
      </Button>
      <Button
        variant="ghost"
        onClick={onAgain}
      >
        {t("overview.deck.again")}
      </Button>
    </section>
  )
}
