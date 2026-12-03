import { render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { SignInCover } from "./SignInCover"

vi.mock("@blobatar/react/gaze", () => ({ useGaze: () => ({ ref: vi.fn() }) }))

afterEach(() => vi.restoreAllMocks())

describe("SignInCover", () => {
  it("draws three grey members and two free seats in the software development scene", () => {
    // jsdom has no layout, and the cover draws its seats only once it has a size.
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      width: 640,
      height: 380,
    } as DOMRect)

    const { container } = render(<SignInCover />)

    expect(container.querySelector("[data-cover]")).toHaveAttribute(
      "data-cover",
      "software-development",
    )
    expect(container.querySelectorAll('[data-seat="member"]')).toHaveLength(3)
    expect(container.querySelectorAll('[data-seat="free"]')).toHaveLength(2)
  })

  it("says in words what the picture shows", () => {
    render(<SignInCover />)

    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Five seats. One is yours.")
    expect(
      screen.getByText("Sign in to see which kvintets are forming right now."),
    ).toBeInTheDocument()
    // The caption carries the meaning, so the picture is not announced on its own.
    expect(screen.queryByRole("img", { name: /.+/ })).not.toBeInTheDocument()
  })
})
