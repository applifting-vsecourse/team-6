import { render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { KvintetCover } from "./KvintetCover"

const members = [
  { seed: "a", anonymous: true },
  { seed: "b", anonymous: true },
]

afterEach(() => vi.restoreAllMocks())

describe("KvintetCover", () => {
  it("draws the scene, the members first and free seats for the rest", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      width: 358,
      height: 160,
    } as DOMRect)

    const { container } = render(
      <KvintetCover
        cover="data-ai"
        members={members}
        label="Cover"
      />,
    )

    expect(screen.getByRole("img", { name: "Cover" })).toHaveAttribute("data-cover", "data-ai")
    expect(container.querySelectorAll('[data-seat="member"]')).toHaveLength(2)
    expect(container.querySelectorAll('[data-seat="free"]')).toHaveLength(3)
    expect(container.querySelector("img")?.getAttribute("src")).toBeTruthy()
  })

  it("draws nothing until it has a size", () => {
    const { container } = render(
      <KvintetCover
        cover="data-ai"
        members={members}
      />,
    )
    expect(container.querySelectorAll("[data-seat]")).toHaveLength(0)
  })
})
