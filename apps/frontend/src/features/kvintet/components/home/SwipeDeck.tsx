import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react"
import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Button } from "@/components/ui/button"
import { formatNumber } from "@/lib/date"
import { useMediaQuery } from "@/lib/useMediaQuery"
import { cn } from "@/lib/utils"

import type { FeedKvintet } from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { ReasonChips, WhoIsIn } from "@/features/kvintet/components/home/TeaserFacts"
import { FeedKvintetCover } from "@/features/kvintet/components/KvintetCover"
import { KvintetDetailsDialog } from "@/features/kvintet/components/KvintetDetailsDialog"
import { formatSharedPreferences } from "@/features/kvintet/lib/formatPreferences"
import { useSlugLabel } from "@/features/kvintet/lib/useSlugLabel"

type SwipeDeckProps = {
  /** The whole feed, best match first. */
  items: FeedKvintet[]
  joiningId: string | null
  onJoin: (kvintetId: string) => void
  onStartOwn: () => void
}

/** A drag at least this far (px) moves on; a shorter one springs back. */
const SWIPE_DISTANCE = 80
/** A press that moves less than this (px) is a tap. */
const TAP_DISTANCE = 8

type Drag = { startX: number; startY: number }

/** A swiped card on its way back under the stack: where it was let go and which side it goes round. */
type Tucked = { kvintet: FeedKvintet; fromX: number; side: -1 | 1 }

const CARD = "overflow-hidden rounded-lg border border-border bg-card"

/** What a deck card shows, for the one in your hand and for the one uncovered under it. */
function DeckCardContent({
  kvintet,
  titleId,
  motion,
  action,
}: {
  kvintet: FeedKvintet
  titleId?: string
  motion?: "hover"
  action: ReactNode
}) {
  const { t } = useTranslation()
  const label = useSlugLabel()

  return (
    <>
      <FeedKvintetCover
        kvintet={kvintet}
        motion={motion}
        className="h-48 w-full shrink-0"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-3 px-4.5">
        <div className="flex items-center justify-between gap-3">
          {kvintet.categories[0] ? (
            <span className="max-w-3/4 truncate rounded-full border border-border bg-card px-3.5 py-1.5 text-small text-foreground">
              {label("categories", kvintet.categories[0])}
            </span>
          ) : null}
          <span className="ml-auto shrink-0 font-mono text-meta tracking-meta text-muted-foreground">
            {t("kvintet.seatCount", {
              filled: formatNumber(kvintet.members.length),
              total: formatNumber(kvintet.capacity),
            })}
          </span>
        </div>
        <h2
          id={titleId}
          className="line-clamp-2 text-h2 font-semibold wrap-anywhere text-foreground"
        >
          {kvintet.title}
        </h2>
        <p className="line-clamp-2 text-compact wrap-anywhere text-muted-foreground">
          {kvintet.description}
        </p>
        <WhoIsIn kvintet={kvintet} />
        <ReasonChips kvintet={kvintet} />
        <p className="truncate text-small text-muted-foreground">
          {formatSharedPreferences(kvintet, t) || t("kvintet.preferences.nothingShared")}
        </p>
        <div className="mt-auto pt-1">{action}</div>
      </div>
    </>
  )
}

/**
 * The phone Home (Figma M4): one kvintet at a time, swiped left for the next and right to go
 * back. Dragging is a convenience; the two buttons do the same for everyone else.
 * A tap on the card opens its details, where joining happens.
 */
export function SwipeDeck({ items, joiningId, onJoin, onStartOwn }: SwipeDeckProps) {
  const { t } = useTranslation()
  const isReducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)")
  const rootRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<Drag | null>(null)
  const endHeadingRef = useRef<HTMLHeadingElement>(null)
  const [index, setIndex] = useState(0)
  const [dx, setDx] = useState(0)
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

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    // The details sheet is portalled, but its events still bubble here through React.
    if (!event.currentTarget.contains(event.target as Node)) return
    dragRef.current = { startX: event.clientX, startY: event.clientY }
  }
  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current
    if (!drag) return
    const moveX = event.clientX - drag.startX
    // Captured only once it is a drag: capturing on press would swallow the button's click.
    if (Math.abs(moveX) >= TAP_DISTANCE) event.currentTarget.setPointerCapture(event.pointerId)
    setDx(moveX)
  }
  const handlePointerUp = (event: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current
    dragRef.current = null
    setDx(0)
    if (!drag) return
    const moveX = event.clientX - drag.startX
    const moveY = event.clientY - drag.startY
    if (Math.abs(moveX) >= SWIPE_DISTANCE) go(index + (moveX < 0 ? 1 : -1), moveX)
    else if (
      Math.abs(moveX) < TAP_DISTANCE &&
      Math.abs(moveY) < TAP_DISTANCE &&
      !(event.target as Element).closest("button")
    ) {
      // The sheet's own button opens it, so focus returns there when it closes.
      rootRef.current?.querySelector<HTMLButtonElement>("[data-details-trigger]")?.click()
    }
  }
  const handlePointerCancel = () => {
    dragRef.current = null
    setDx(0)
  }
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
      onPointerDown={leaving ? undefined : handlePointerDown}
      onPointerMove={leaving ? undefined : handlePointerMove}
      onPointerUp={leaving ? undefined : handlePointerUp}
      onPointerCancel={leaving ? undefined : handlePointerCancel}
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
        CARD,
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
  const counter = isEnd
    ? t("overview.deck.counterDone", { total: formatNumber(total) })
    : t("overview.deck.counter", { current: formatNumber(index + 1), total: formatNumber(total) })

  return (
    <div
      ref={rootRef}
      role="group"
      aria-roledescription={t("overview.deck.roleDescription")}
      aria-label={t("overview.deck.label")}
      className="flex flex-col gap-4 rounded-lg outline-offset-4"
    >
      <div className="flex items-center justify-between gap-3">
        <p
          aria-live="polite"
          className="font-mono text-meta tracking-meta text-muted-foreground uppercase"
        >
          {counter}
        </p>
        <Button
          variant="ghost"
          asChild
        >
          <Link to={ROUTES.kvintetFeed}>{t("overview.deck.seeAsList")}</Link>
        </Button>
      </div>
      <div
        role="progressbar"
        aria-label={counter}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={Math.min(index + 1, total)}
        className="h-1.5 overflow-hidden rounded-full bg-accent"
      >
        <div
          className="h-full rounded-full bg-highlight transition-[width]"
          style={{ width: `${(Math.min(index + 1, total) / total) * 100}%` }}
        />
      </div>

      {/* One stack for every state, so a swiped card keeps its element even under the end card. */}
      <div className="relative isolate pb-2">
        {!isEnd && underIndex !== null ? (
          <div
            aria-hidden
            inert
            data-under-card
            className={cn("absolute inset-x-0 top-0 bottom-2 flex flex-col gap-3 pb-4.5", CARD)}
          >
            {under ? (
              <DeckCardContent
                kvintet={under}
                action={<Button className="w-full">{t("kvintet.details.open")}</Button>}
              />
            ) : (
              <div className="flex flex-col gap-3.5 p-5">
                <p className="text-h2 font-semibold text-foreground">
                  {t("overview.deck.endTitle")}
                </p>
                <p className="text-compact text-muted-foreground">
                  {t("overview.deck.endText", { count: total })}
                </p>
              </div>
            )}
          </div>
        ) : !isEnd && index < total - 1 ? (
          /* At rest, the edge of the next card peeks out from behind this one. */
          <div
            aria-hidden
            className="absolute inset-x-3 top-2 -bottom-0 rounded-lg border border-border bg-card"
          />
        ) : null}
        {isEnd || !kvintet ? (
          <section
            key="end"
            data-deck-front
            className="relative z-10 flex flex-col gap-3.5 rounded-lg border border-border bg-card p-5"
          >
            <h2
              ref={endHeadingRef}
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
              onClick={() => go(0)}
            >
              {t("overview.deck.again")}
            </Button>
          </section>
        ) : (
          renderCard(kvintet, null)
        )}
        {/* After the card on top, so "the first card" in the page is always the one in play. */}
        {tucked && tucked.kvintet.id !== kvintet?.id ? renderCard(tucked.kvintet, tucked) : null}
      </div>

      {isEnd || !kvintet ? null : (
        <>
          <p className="text-center text-small text-muted-foreground">{t("overview.deck.hint")}</p>
          {/* Same destination as the swipes, for keyboard and screen reader users. */}
          <div className="sr-only focus-within:not-sr-only focus-within:flex focus-within:gap-3">
            <Button
              variant="ghost"
              size="sm"
              disabled={index === 0}
              onClick={() => go(index - 1)}
            >
              {t("overview.deck.previous")}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => go(index + 1)}
            >
              {t("overview.deck.next")}
            </Button>
          </div>
          <section className="flex flex-col gap-2.5 border-t border-border pt-4">
            <p className="text-h3 font-semibold text-foreground">
              {t("overview.deck.nothingCaught")}
            </p>
            <p className="text-small text-muted-foreground">{t("overview.deck.startOwnHint")}</p>
            <Button
              variant="outline"
              onClick={onStartOwn}
            >
              {t("overview.noKvintet.startOwn")}
            </Button>
          </section>
        </>
      )}
    </div>
  )
}
