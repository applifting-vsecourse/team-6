import type { RefObject } from "react"
import { act, renderHook } from "@testing-library/react"

import { useStickToBottom } from "./useStickToBottom"

type Geometry = { scrollHeight: number; scrollTop: number; clientHeight: number }

// jsdom has no layout, so the scroller is a plain object with the three numbers the hook reads.
const render = (element: Geometry, id: number) => {
  const ref = { current: element } as unknown as RefObject<HTMLDivElement>
  return renderHook(({ lastId }) => useStickToBottom(ref, lastId), { initialProps: { lastId: id } })
}

describe("useStickToBottom", () => {
  it("opens at the newest message and follows new ones while the reader is at the bottom", () => {
    const element = { scrollHeight: 1000, scrollTop: 0, clientHeight: 300 }
    const { result, rerender } = render(element, 1)
    expect(element.scrollTop).toBe(1000)

    element.scrollHeight = 1100
    rerender({ lastId: 2 })

    expect(element.scrollTop).toBe(1100)
    expect(result.current.hasNew).toBe(false)
  })

  it("leaves a reader who scrolled up alone and offers a jump instead", () => {
    const element = { scrollHeight: 1000, scrollTop: 0, clientHeight: 300 }
    const { result, rerender } = render(element, 1)

    element.scrollTop = 100
    act(() => result.current.onScroll())
    rerender({ lastId: 2 })

    expect(element.scrollTop).toBe(100)
    expect(result.current.hasNew).toBe(true)

    act(() => result.current.scrollToBottom())

    expect(element.scrollTop).toBe(1000)
    expect(result.current.hasNew).toBe(false)
  })

  // On a phone the full-height chat gets shorter when the keyboard opens.
  it("keeps the newest message in view when the list is resized, unless the reader scrolled up", () => {
    let resize: () => void = () => undefined
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          resize = callback
        }
        observe = vi.fn()
        disconnect = vi.fn()
      },
    )
    const element = { scrollHeight: 1000, scrollTop: 0, clientHeight: 500 }
    const { result } = render(element, 1)

    element.scrollTop = 500
    element.clientHeight = 200
    act(() => resize())
    expect(element.scrollTop).toBe(1000)

    element.scrollTop = 100
    act(() => result.current.onScroll())
    act(() => resize())
    expect(element.scrollTop).toBe(100)
    vi.unstubAllGlobals()
  })
})
