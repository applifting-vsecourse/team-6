import { useCallback, useEffect, useRef, useState } from "react"
import { animate, useMotionValue, useReducedMotion } from "motion/react"

import { placeBubble, preferredBubbleWidth } from "./bubblePlacement"
import { trackPointer } from "./lookAway"
import type { BubbleLayout } from "./MascotBubble"
import { useMascotContext } from "./MascotContext"
import { stickyRect } from "./stickyRect"

const FLIGHT = { type: "spring", stiffness: 140, damping: 20, mass: 0.9 } as const

/**
 * Where the mascot is: springs to the anchor of the current stage, follows it while the page
 * scrolls, and places the bubble beside it. `measuredWidth` is the bubble's real width, once known.
 */
export function useMascotFlight(measuredWidth: number | undefined) {
  const context = useMascotContext()
  const shouldReduceMotion = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const width = useMotionValue(0)
  const height = useMotionValue(0)
  const placed = useRef(false)
  const flight = useRef(0)
  const [layout, setLayout] = useState<BubbleLayout | null>(null)
  // The bubble waits for the mascot to land.
  const [isArrived, setIsArrived] = useState(false)
  // The anchor has scrolled under the sticky header: the mascot must not ride over it.
  const [isBehindHeader, setIsBehindHeader] = useState(false)

  const stage = context?.stage ?? null
  const bubbleWidth = stage?.bubble ? preferredBubbleWidth(stage.bubble) : undefined
  const anchorId = stage?.anchorId
  const slotId = stage?.bubble?.slotId
  const prefer = stage?.bubble?.prefer
  const resolveAnchor = context?.resolveAnchor
  const subscribe = context?.subscribe

  /** `shouldFly`: spring to the anchor. Otherwise follow it at once, unless a flight is under way. */
  const follow = useCallback(
    (shouldFly: boolean) => {
      const element = anchorId ? resolveAnchor?.(anchorId) : null
      const rect = element ? stickyRect(element) : null
      if (!element || !rect || rect.width === 0) {
        // Nowhere to stand yet (the next page is still mounting): say nothing, rather than the
        // new words from the old place.
        setLayout(null)
        return
      }

      const isInFlight = flight.current !== 0
      const isMoving =
        Math.abs(x.get() - rect.left) > 1 ||
        Math.abs(y.get() - rect.top) > 1 ||
        Math.abs(width.get() - rect.width) > 1
      if (
        !placed.current ||
        shouldReduceMotion ||
        (!shouldFly && !isInFlight) ||
        (!isMoving && !isInFlight)
      ) {
        flight.current = 0
        x.set(rect.left)
        y.set(rect.top)
        width.set(rect.width)
        height.set(rect.height)
        setIsArrived(true)
      } else {
        setIsArrived(false)
        const id = Math.max(1, flight.current + 1)
        flight.current = id
        void Promise.all([
          animate(x, rect.left, FLIGHT),
          animate(y, rect.top, FLIGHT),
          animate(width, rect.width, FLIGHT),
          animate(height, rect.height, FLIGHT),
        ]).then(() => {
          // A newer flight has taken over when the ids differ.
          if (flight.current !== id) return
          flight.current = 0
          setIsArrived(true)
        })
      }
      placed.current = true

      // The header is sticky and the mascot floats above everything, so an anchor that scrolls
      // under the header would carry the mascot across it. An anchor inside the header is fine.
      const header = document.querySelector("header")
      const isCovered =
        !header?.contains(element) && rect.top < (header?.getBoundingClientRect().bottom ?? 0)
      setIsBehindHeader(isCovered)

      const slot = slotId ? resolveAnchor?.(slotId)?.getBoundingClientRect() : null
      const next =
        rect.isQuiet || isCovered
          ? null
          : placeBubble(
              rect,
              { width: window.innerWidth, height: window.innerHeight },
              { preferredWidth: measuredWidth ?? bubbleWidth, slot, prefer },
            )
      // This runs on every scroll event: only a bubble that really moved may redraw.
      setLayout((previous) => (JSON.stringify(previous) === JSON.stringify(next) ? previous : next))
    },
    [
      anchorId,
      slotId,
      prefer,
      resolveAnchor,
      shouldReduceMotion,
      bubbleWidth,
      measuredWidth,
      x,
      y,
      width,
      height,
    ],
  )

  useEffect(() => trackPointer(), [])

  useEffect(() => {
    if (!anchorId) return
    // Deferred: the page may still be laying itself out, and an effect must not set state itself.
    const frame = requestAnimationFrame(() => follow(true))
    const onViewportChange = () => follow(false)
    window.addEventListener("scroll", onViewportChange, { passive: true })
    window.addEventListener("resize", onViewportChange)
    // A page may still be laying itself out when the anchor appears.
    const observer = new ResizeObserver(onViewportChange)
    observer.observe(document.body)
    const unsubscribe = subscribe?.(() => follow(true))
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll", onViewportChange)
      window.removeEventListener("resize", onViewportChange)
      observer.disconnect()
      unsubscribe?.()
    }
  }, [anchorId, follow, subscribe])

  // The next appearance starts on its anchor instead of flying in from where it left.
  const resetFlight = () => {
    placed.current = false
    flight.current = 0
  }

  return { x, y, width, height, layout, isArrived, isBehindHeader, resetFlight }
}
