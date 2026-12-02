import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import { ClampedText } from "@/features/kvintet/components/ClampedText"

// jsdom does no layout, so the test decides whether the clamped text overflows.
const stubOverflow = (isOverflowing: boolean) => {
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(20)
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(isOverflowing ? 60 : 20)
}

afterEach(() => vi.restoreAllMocks())

describe("ClampedText", () => {
  it("is plain text when nothing is cut", () => {
    stubOverflow(false)
    render(
      <ClampedText
        text="Short"
        clamp="line-clamp-2"
      />,
    )

    expect(screen.getByText("Short")).toHaveClass("line-clamp-2")
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  it("shows the whole text on hover and on tap when it is cut", async () => {
    stubOverflow(true)
    render(
      <ClampedText
        text="A very long role"
        clamp="line-clamp-2"
      />,
    )

    const button = screen.getByRole("button", { name: "A very long role" })
    expect(button).toHaveAttribute("title", "A very long role")
    expect(button).toHaveAttribute("aria-expanded", "false")

    await userEvent.click(button)
    expect(screen.getByRole("button")).toHaveAttribute("aria-expanded", "true")
    expect(screen.getByText("A very long role")).not.toHaveClass("line-clamp-2")

    await userEvent.click(screen.getByRole("button"))
    expect(screen.getByText("A very long role")).toHaveClass("line-clamp-2")
  })
})
