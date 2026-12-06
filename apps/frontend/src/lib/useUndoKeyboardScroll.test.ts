import { renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { useUndoKeyboardScroll } from "./useUndoKeyboardScroll"

// What iOS 26 Safari does for a focused field at the bottom of a 714px chat: the window shrinks to
// 404px above the keyboard and the page is left scrolled by 310px, though the resized page fits.
const setUp = ({ pageBottom, scrollY }: { pageBottom: number; scrollY: number }) => {
  const viewport = Object.assign(new EventTarget(), { height: 404 })
  vi.stubGlobal("visualViewport", viewport)
  vi.stubGlobal("scrollY", scrollY)
  const scrollTo = vi.fn()
  vi.stubGlobal("scrollTo", scrollTo)
  vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => (run(0), 1))
  vi.stubGlobal("cancelAnimationFrame", () => undefined)

  const page = document.createElement("div")
  // Measured on screen, so after the scroll: top of the document is at -scrollY.
  page.getBoundingClientRect = () => ({ bottom: pageBottom - scrollY }) as DOMRect
  return { viewport, scrollTo, ref: { current: page } }
}

describe("useUndoKeyboardScroll", () => {
  afterEach(() => vi.unstubAllGlobals())

  it("scrolls back to the top when the resized page fits above the keyboard", () => {
    const { viewport, scrollTo, ref } = setUp({ pageBottom: 404, scrollY: 310 })
    renderHook(() => useUndoKeyboardScroll(ref))

    viewport.dispatchEvent(new Event("resize"))

    expect(scrollTo).toHaveBeenCalledWith(0, 0)
  })

  it("scrolls back only as far as keeps the bottom of the page visible", () => {
    const { scrollTo, ref } = setUp({ pageBottom: 450, scrollY: 310 })
    renderHook(() => useUndoKeyboardScroll(ref))

    window.dispatchEvent(new Event("scroll"))

    expect(scrollTo).toHaveBeenCalledWith(0, 46)
  })

  it("leaves a page that is not scrolled too far alone, and does nothing when disabled", () => {
    const fits = setUp({ pageBottom: 404, scrollY: 0 })
    renderHook(() => useUndoKeyboardScroll(fits.ref))
    fits.viewport.dispatchEvent(new Event("resize"))
    expect(fits.scrollTo).not.toHaveBeenCalled()

    const disabled = setUp({ pageBottom: 404, scrollY: 310 })
    renderHook(() => useUndoKeyboardScroll(disabled.ref, false))
    disabled.viewport.dispatchEvent(new Event("resize"))
    expect(disabled.scrollTo).not.toHaveBeenCalled()
  })
})
