import { act, renderHook } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { useIsKeyboardOpen } from "./useIsKeyboardOpen"

const stubViewport = (height: number, scale = 1) => {
  const viewport = Object.assign(new EventTarget(), { height, offsetTop: 0, scale })
  vi.stubGlobal("visualViewport", viewport)
  vi.stubGlobal("innerHeight", 800)
  return viewport
}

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
