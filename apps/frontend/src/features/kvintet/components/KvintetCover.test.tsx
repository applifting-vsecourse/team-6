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
