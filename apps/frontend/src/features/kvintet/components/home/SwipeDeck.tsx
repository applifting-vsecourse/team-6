import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react"
import { useTranslation } from "react-i18next"

import { useMediaQuery } from "@/lib/useMediaQuery"
import { cn } from "@/lib/utils"

import type { FeedKvintet } from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { DECK_CARD, DeckCardContent } from "@/features/kvintet/components/home/DeckCardContent"
import { DeckEndCard } from "@/features/kvintet/components/home/DeckEndCard"
import { DeckFooter } from "@/features/kvintet/components/home/DeckFooter"
import { DeckProgress } from "@/features/kvintet/components/home/DeckProgress"
import { DeckUnderCard } from "@/features/kvintet/components/home/DeckUnderCard"
import { KvintetDetailsDialog } from "@/features/kvintet/components/KvintetDetailsDialog"
import { useCardDrag } from "@/features/kvintet/hooks/useCardDrag"

type SwipeDeckProps = {
  /** The suggested kvintets, best match first. */
  items: FeedKvintet[]
  joiningId: string | null
  onJoin: (kvintetId: string) => void
  onStartOwn: () => void
}

/** A swiped card on its way back under the stack: where it was let go and which side it goes round. */
type Tucked = { kvintet: FeedKvintet; fromX: number; side: -1 | 1 }

/**
 * The phone Home (Figma M4): one kvintet at a time, swiped left for the next and right to go
 * back. Dragging is a convenience; the two buttons do the same for everyone else.
 * A tap on the card opens its details, where joining happens.
 */
export function SwipeDeck({ items, joiningId, onJoin, onStartOwn }: SwipeDeckProps) {
  const { t } = useTranslation()
  const isReducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)")
  const rootRef = useRef<HTMLDivElement>(null)
  const endHeadingRef = useRef<HTMLHeadingElement>(null)
  const [index, setIndex] = useState(0)
  const [tucked, setTucked] = useState<Tucked | null>(null)
  const total = items.length
  const isEnd = index >= total
  const kvintet = items[index]

  // Passing the last card swaps the whole branch, buttons included: keep keyboard focus in the deck.
  useEffect(() => {
    if (isEnd) endHeadingRef.current?.focus()
  }, [isEnd])

  // A card taller than the one now on top would stick out below it: trim that on the way under.
  useLayoutEffect(() => {
    const card = rootRef.current?.querySelector<HTMLElement>("[data-tucking-card]")
    const front = rootRef.current?.querySelector<HTMLElement>("[data-deck-front]")
    if (!card || !front) return
    const overhang = Math.max(card.offsetHeight - front.offsetHeight, 0)
    card.style.setProperty("--tuck-overhang", `${overhang}px`)
  }, [tucked])

  const go = (next: number, fromX = 0) => {
    const target = Math.min(Math.max(next, 0), total)
    const leaving = items[index]
    if (target === index) return
    // A drag goes round the side it was pulled to; a button takes the side its swipe would.
    const isLeftward = fromX ? fromX < 0 : target > index
    setTucked(
      leaving && !isReducedMotion ? { kvintet: leaving, fromX, side: isLeftward ? -1 : 1 } : null,
    )
    setIndex(target)
  }

  const { dx, dragHandlers } = useCardDrag({
    onSwipe: (moveX) => go(index + (moveX < 0 ? 1 : -1), moveX),
    // The sheet's own button opens it, so focus returns there when it closes.
    onTap: () =>
      rootRef.current?.querySelector<HTMLButtonElement>("[data-details-trigger]")?.click(),
  })
  // What the drag is uncovering: left shows the next card (or the end), right the previous one.
  const underIndex = dx < 0 ? index + 1 : dx > 0 && index > 0 ? index - 1 : null
  const under = underIndex === null ? undefined : items[underIndex]
  // The card on top and the one going under are the same element under the same key, so a swiped
  // card slides away as it is: a copy would measure its cover while rotated and redraw it.
  const renderCard = (card: FeedKvintet, leaving: Tucked | null) => (
    <article
      key={card.id}
      aria-labelledby={`deck-${card.id}`}
      aria-hidden={leaving ? true : undefined}
      inert={Boolean(leaving)}
      data-deck-front={leaving ? undefined : true}
      data-tucking-card={leaving ? true : undefined}
      {...(leaving ? undefined : dragHandlers)}
      onAnimationEnd={(event) => {
        if (leaving && event.target === event.currentTarget) setTucked(null)
      }}
      style={
        leaving
          ? ({
              "--tuck-from": `${leaving.fromX}px`,
              "--tuck-turn": `${leaving.fromX / 20}deg`,
              "--tuck-side": leaving.side,
            } as CSSProperties)
          : { transform: `translateX(${dx}px) rotate(${dx / 20}deg)` }
      }
      className={cn(
        "flex touch-pan-y flex-col gap-3 pb-4.5 select-none",
        DECK_CARD,
        leaving
          ? "pointer-events-none absolute inset-x-0 top-0 animate-deck-tuck"
          : "relative z-10",
        !leaving && !isReducedMotion && dx === 0 && "transition-transform duration-200",
      )}
    >
      <DeckCardContent
        kvintet={card}
        titleId={`deck-${card.id}`}
        motion="hover"
        action={
          <KvintetDetailsDialog
            kvintet={card}
            isJoining={joiningId === card.id}
            isDisabled={Boolean(joiningId)}
            onJoin={onJoin}
            triggerLabel={t("kvintet.details.open")}
            triggerVariant="default"
            triggerClassName="w-full"
          />
        }
      />
    </article>
  )

  return (
    <div
      ref={rootRef}
      role="group"
      aria-roledescription={t("overview.deck.roleDescription")}
      aria-label={t("overview.deck.label")}
      className="flex flex-col gap-4 rounded-lg outline-offset-4"
    >
      <DeckProgress
        index={index}
        total={total}
      />

      {/* One stack for every state, so a swiped card keeps its element even under the end card. */}
      <div className="relative isolate pb-2">
        {!isEnd && underIndex !== null ? (
          <DeckUnderCard
            kvintet={under}
            total={total}
          />
        ) : !isEnd && index < total - 1 ? (
          /* At rest, the edge of the next card peeks out from behind this one. */
          <div
            aria-hidden
            className="absolute inset-x-3 top-2 -bottom-0 rounded-lg border border-border bg-card"
          />
        ) : null}
        {isEnd || !kvintet ? (
          <DeckEndCard
            key="end"
            headingRef={endHeadingRef}
            total={total}
            onStartOwn={onStartOwn}
            onAgain={() => go(0)}
          />
        ) : (
          renderCard(kvintet, null)
        )}
        {/* After the card on top, so "the first card" in the page is always the one in play. */}
        {tucked && tucked.kvintet.id !== kvintet?.id ? renderCard(tucked.kvintet, tucked) : null}
      </div>

      {isEnd || !kvintet ? null : (
        <DeckFooter
          isFirst={index === 0}
          onPrevious={() => go(index - 1)}
          onNext={() => go(index + 1)}
          onStartOwn={onStartOwn}
        />
      )}
    </div>
  )
}
