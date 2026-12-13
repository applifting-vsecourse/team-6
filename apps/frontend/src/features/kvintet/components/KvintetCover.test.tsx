import { render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import cs from "@/i18n/locales/cs.json"

import { KvintetCover, scenes, sceneUrl } from "./KvintetCover"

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

  it("fills the seats from the middle outwards and gives only joined seats a shadow", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      width: 384,
      height: 190,
    } as DOMRect)

    const { container } = render(
      <KvintetCover
        cover="data-ai"
        members={[...members, { seed: "c", anonymous: true }]}
      />,
    )

    // Three joined stand on seats 2, 3 and 4 (Figma K1); the outer two stay dashed circles.
    const seatsLeft = [...container.querySelectorAll<HTMLElement>("[data-seat]")].map(
      (seat) => [seat.dataset.seat, parseFloat(seat.style.left)] as const,
    )
    const members3 = seatsLeft.filter(([kind]) => kind === "member").map(([, left]) => left)
    const free = seatsLeft.filter(([kind]) => kind === "free").map(([, left]) => left)
    expect(Math.min(...free)).toBeLessThan(Math.min(...members3))
    expect(Math.max(...free)).toBeGreaterThan(Math.max(...members3))
    // One shadow ellipse per joined blobatar, none under a free seat.
    expect(container.querySelectorAll(".bg-seat-shadow")).toHaveLength(3)
  })

  it("shows a fallback scene for a slug without art", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      width: 358,
      height: 160,
    } as DOMRect)

    const { container } = render(
      <KvintetCover
        cover="unknown-slug"
        members={members}
      />,
    )

    expect(container.querySelector("img")?.getAttribute("src")).toBe(
      sceneUrl("software-development", "light"),
    )
  })

  it("has a light and a dark scene for every category the app knows", () => {
    for (const slug of Object.keys(cs.categories)) {
      expect(scenes[`/src/assets/covers/${slug}.light.svg`], `${slug} light`).toBeDefined()
      expect(scenes[`/src/assets/covers/${slug}.dark.svg`], `${slug} dark`).toBeDefined()
    }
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
