import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { CornerBackground } from "@/components/CornerBackground"

describe("CornerBackground", () => {
  it("is decorative: hidden from assistive tech, no text, no clicks", () => {
    const { container } = render(<CornerBackground />)
    const root = screen.getByTestId("corner-background")
    expect(root).toHaveAttribute("aria-hidden", "true")
    expect(root).toHaveClass("pointer-events-none")
    expect(container).toHaveTextContent("")
  })

  it("colours every shape with a token, never a hex", () => {
    const { container } = render(<CornerBackground />)
    expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,6}/i)
    expect(container.querySelectorAll("svg")).toHaveLength(5)
  })
})
