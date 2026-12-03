import { act, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { useScrolledPast } from "@/lib/useScrolledPast"

function Probe() {
  const { ref, isPast } = useScrolledPast()
  return <div ref={ref}>{isPast ? "past" : "here or ahead"}</div>
}

describe("useScrolledPast", () => {
  afterEach(() => vi.unstubAllGlobals())

  it.each([
    ["is on screen", true, 300, "here or ahead"],
    ["has not been reached yet", false, 900, "here or ahead"],
    ["is gone under the header", false, 16, "past"],
    ["is far above", false, -400, "past"],
  ])("when the element %s", (_, isIntersecting, top, expected) => {
    let report: IntersectionObserverCallback = () => undefined
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe = vi.fn()
        disconnect = vi.fn()
        constructor(callback: IntersectionObserverCallback) {
          report = callback
        }
      },
    )
    render(<Probe />)

    act(() =>
      report(
        [{ isIntersecting, boundingClientRect: { top } }] as unknown as IntersectionObserverEntry[],
        {} as IntersectionObserver,
      ),
    )

    expect(screen.getByText(expected)).toBeInTheDocument()
  })
})
