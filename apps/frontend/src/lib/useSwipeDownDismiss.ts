import { useRef, type PointerEvent, type TouchEvent } from "react"

const DISMISS_DRAG_PX = 100
// These keep their own gestures. A mouse drag must also leave anything clickable alone, or letting
// go would click it.
const TOUCH_KEEPS = "input, textarea, select, [role=slider]"
const MOUSE_KEEPS = `${TOUCH_KEEPS}, button, a, label`

/** Something between the finger and the sheet is scrolled: a downward drag scrolls it back first. */
function isScrolled(target: Element, sheet: Element): boolean {
  for (let element: Element | null = target; element; element = element.parentElement) {
    if (element.scrollTop > 0) return true
    if (element === sheet) break
  }
  return false
}

/**
 * Swipe a phone sheet down to close it. Spread `handlers` on the sheet and give `closeRef` to a
 * hidden close button of the dialog, so closing goes through Radix and controlled and uncontrolled
 * dialogs both work. A drag that starts on `[data-sheet-handle]` works however far the sheet is
 * scrolled; anywhere else only from the top.
 */
export function useSwipeDownDismiss(isEnabled: boolean) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const drag = useRef<{ startY: number; dy: number; target: Element; isHandle: boolean } | null>(
    null,
  )

  const snapBack = (sheet: HTMLElement) => {
    sheet.style.transition = "transform 200ms ease-out"
    sheet.style.transform = ""
    sheet.style.userSelect = ""
  }

  const begin = (sheet: HTMLElement, target: Element, startY: number, keeps: string) => {
    drag.current = null
    // Touches in a portaled popup (Select) bubble here too.
    if (!isEnabled || !sheet.contains(target) || target.closest(keeps)) return false
    const isHandle = Boolean(target.closest("[data-sheet-handle]"))
    if (!isHandle && isScrolled(target, sheet)) return false
    drag.current = { startY, dy: 0, target, isHandle }
    sheet.style.transition = "none"
    return true
  }

  const move = (sheet: HTMLElement, y: number) => {
    const current = drag.current
    if (!current) return
    // The sheet or its body scrolled meanwhile; scrolling is not a dismiss.
    if (!current.isHandle && isScrolled(current.target, sheet)) return
    current.dy = Math.max(0, y - current.startY)
    sheet.style.transform = `translateY(${current.dy}px)`
  }

  const end = (sheet: HTMLElement) => {
    const current = drag.current
    if (!current) return
    drag.current = null
    if (current.dy <= DISMISS_DRAG_PX) return snapBack(sheet)
    // The exit animation starts from the dragged position. If the dialog refuses to close
    // (e.g. a delete in flight), it is still open next frame: put it back.
    closeRef.current?.click()
    requestAnimationFrame(() => {
      if (sheet.dataset.state === "open") snapBack(sheet)
    })
  }

  const cancel = (sheet: HTMLElement) => {
    if (!drag.current) return
    drag.current = null
    snapBack(sheet)
  }

  const handlers = {
    onTouchStart: (e: TouchEvent<HTMLElement>) => {
      const touch = e.touches.length === 1 ? e.touches[0] : undefined
      if (!touch) return cancel(e.currentTarget)
      begin(e.currentTarget, e.target as Element, touch.clientY, TOUCH_KEEPS)
    },
    onTouchMove: (e: TouchEvent<HTMLElement>) => {
      const touch = e.touches[0]
      if (touch) move(e.currentTarget, touch.clientY)
    },
    onTouchEnd: (e: TouchEvent<HTMLElement>) => end(e.currentTarget),
    onTouchCancel: (e: TouchEvent<HTMLElement>) => cancel(e.currentTarget),
    // A narrow desktop window gets the same sheet, dragged with the mouse. Touch is handled above
    // (its pointer events are cancelled as soon as the browser starts to scroll).
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return
      if (!begin(e.currentTarget, e.target as Element, e.clientY, MOUSE_KEEPS)) return
      e.currentTarget.style.userSelect = "none"
      e.currentTarget.setPointerCapture?.(e.pointerId)
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType === "mouse") move(e.currentTarget, e.clientY)
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType === "mouse") end(e.currentTarget)
    },
    onPointerCancel: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType === "mouse") cancel(e.currentTarget)
    },
  }

  return { closeRef, handlers }
}
