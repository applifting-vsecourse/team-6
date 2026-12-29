import { useRef, useState, type PointerEvent } from "react"

/** A drag at least this far (px) moves on; a shorter one springs back. */
const SWIPE_DISTANCE = 80
/** A press that moves less than this (px) is a tap. */
const TAP_DISTANCE = 8

type Drag = { startX: number; startY: number }

type CardDragOptions = {
  /** `moveX`: how far it was dragged, negative to the left. */
  onSwipe: (moveX: number) => void
  onTap: () => void
}

/** Tells a swipe on a card from a tap; `dx` is how far it is dragged right now. */
export function useCardDrag({ onSwipe, onTap }: CardDragOptions) {
  const dragRef = useRef<Drag | null>(null)
  const [dx, setDx] = useState(0)

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    // The details sheet is portalled, but its events still bubble here through React.
    if (!event.currentTarget.contains(event.target as Node)) return
    dragRef.current = { startX: event.clientX, startY: event.clientY }
  }
  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current
    if (!drag) return
    const moveX = event.clientX - drag.startX
    // Captured only once it is a drag: capturing on press would swallow the button's click.
    if (Math.abs(moveX) >= TAP_DISTANCE) event.currentTarget.setPointerCapture(event.pointerId)
    setDx(moveX)
  }
  const onPointerUp = (event: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current
    dragRef.current = null
    setDx(0)
    if (!drag) return
    const moveX = event.clientX - drag.startX
    const moveY = event.clientY - drag.startY
    if (Math.abs(moveX) >= SWIPE_DISTANCE) onSwipe(moveX)
    else if (
      Math.abs(moveX) < TAP_DISTANCE &&
      Math.abs(moveY) < TAP_DISTANCE &&
      !(event.target as Element).closest("button")
    ) {
      onTap()
    }
  }
  const onPointerCancel = () => {
    dragRef.current = null
    setDx(0)
  }

  return { dx, dragHandlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel } }
}
