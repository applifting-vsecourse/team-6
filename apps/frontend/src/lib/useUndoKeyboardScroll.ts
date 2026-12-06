import { useEffect, type RefObject } from "react"

/**
 * For a page sized to what the keyboard leaves visible (the phone chat): keeps the page from being
 * scrolled further than it takes to show the bottom of `ref`.
 *
 * iOS 26 Safari decides how far to scroll for a focused field before the page has resized to the
 * keyboard, and keeps the page scrollable by the keyboard's height. So a field at the bottom of a
 * full-height page ends up at the top of the screen, with everything above it off screen and an
 * empty gap below. This scrolls back as soon as the page has resized.
 */
export function useUndoKeyboardScroll(ref: RefObject<HTMLElement | null>, isEnabled = true) {
  useEffect(() => {
    const viewport = window.visualViewport
    if (!isEnabled || !viewport) return

    let frame = 0
    const settle = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const element = ref.current
        if (!element) return
        const bottom = element.getBoundingClientRect().bottom + window.scrollY
        const enough = Math.max(0, Math.ceil(bottom - viewport.height))
        if (window.scrollY > enough) window.scrollTo(0, enough)
      })
    }

    viewport.addEventListener("resize", settle)
    viewport.addEventListener("scroll", settle)
    window.addEventListener("scroll", settle)
    return () => {
      cancelAnimationFrame(frame)
      viewport.removeEventListener("resize", settle)
      viewport.removeEventListener("scroll", settle)
      window.removeEventListener("scroll", settle)
    }
  }, [ref, isEnabled])
}
