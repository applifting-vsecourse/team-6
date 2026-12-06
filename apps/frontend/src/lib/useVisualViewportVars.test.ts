import { act, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { useIsKeyboardOpen, useVisualViewportVars } from "./useVisualViewportVars"

const root = document.documentElement.style

const stubViewport = (height: number, scale = 1) => {
  const viewport = Object.assign(new EventTarget(), { height, offsetTop: 0, scale })
  vi.stubGlobal("visualViewport", viewport)
  vi.stubGlobal("innerHeight", 800)
  return viewport
}

describe("useVisualViewportVars", () => {
  afterEach(() => vi.unstubAllGlobals())

  it("publishes the visible height and keyboard inset, and cleans up", () => {
    const viewport = stubViewport(800)

    const { unmount } = renderHook(() => useVisualViewportVars())
    expect(root.getPropertyValue("--keyboard-inset")).toBe("0px")

    viewport.height = 500
    viewport.dispatchEvent(new Event("resize"))
    expect(root.getPropertyValue("--vv-height")).toBe("500px")
    expect(root.getPropertyValue("--keyboard-inset")).toBe("300px")

    unmount()
    expect(root.getPropertyValue("--vv-height")).toBe("")
    expect(root.getPropertyValue("--keyboard-inset")).toBe("")
  })

  it("keeps the variables until the last of several dialogs unmounts", () => {
    stubViewport(500)

    const first = renderHook(() => useVisualViewportVars())
    const second = renderHook(() => useVisualViewportVars())
    first.unmount()
    expect(root.getPropertyValue("--vv-height")).toBe("500px")

    second.unmount()
    expect(root.getPropertyValue("--vv-height")).toBe("")
  })

  it("does not mistake pinch-zoom for a keyboard", () => {
    stubViewport(400, 2)

    const { unmount } = renderHook(() => useVisualViewportVars())
    expect(root.getPropertyValue("--keyboard-inset")).toBe("0px")
    expect(root.getPropertyValue("--vv-height")).toBe("800px")
    unmount()
  })

  it("does nothing without visualViewport", () => {
    vi.stubGlobal("visualViewport", undefined)
    expect(() => renderHook(() => useVisualViewportVars())).not.toThrow()
  })
})

describe("useIsKeyboardOpen", () => {
  afterEach(() => vi.unstubAllGlobals())

  it("follows the keyboard as it opens and closes", () => {
    const viewport = stubViewport(800)
    const { result } = renderHook(() => useIsKeyboardOpen())
    expect(result.current).toBe(false)

    act(() => {
      viewport.height = 500
      viewport.dispatchEvent(new Event("resize"))
    })
    expect(result.current).toBe(true)

    act(() => {
      viewport.height = 800
      viewport.dispatchEvent(new Event("resize"))
    })
    expect(result.current).toBe(false)
  })

  // iOS 26 Safari shrinks the window along with the visual viewport; `100svh` keeps the full height.
  it("sees the keyboard when the window shrinks with it", () => {
    const svh = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(800)
    const viewport = stubViewport(800)
    const { result } = renderHook(() => useIsKeyboardOpen())

    act(() => {
      vi.stubGlobal("innerHeight", 404)
      viewport.height = 404
      viewport.dispatchEvent(new Event("resize"))
    })
    expect(result.current).toBe(true)
    expect(
      document.body.querySelector("[aria-hidden]"),
      "the 100svh probe is left behind",
    ).toBeNull()
    svh.mockRestore()
  })

  // The snapshot runs on every render; measuring 100svh there would force a layout each time.
  it("measures the page height on resize, not on every render", () => {
    stubViewport(800)
    const { rerender } = renderHook(() => useIsKeyboardOpen())
    const append = vi.spyOn(document.body, "appendChild")

    rerender()
    rerender()
    expect(append).not.toHaveBeenCalled()
    append.mockRestore()
  })

  // A browser's collapsing address bar also changes the height, by much less than a keyboard.
  it("ignores the browser bars", () => {
    stubViewport(710)
    expect(renderHook(() => useIsKeyboardOpen()).result.current).toBe(false)
  })

  it("does not mistake pinch-zoom for a keyboard", () => {
    stubViewport(400, 2)
    expect(renderHook(() => useIsKeyboardOpen()).result.current).toBe(false)
  })

  it("says no without visualViewport", () => {
    vi.stubGlobal("visualViewport", undefined)
    expect(renderHook(() => useIsKeyboardOpen()).result.current).toBe(false)
  })
})
