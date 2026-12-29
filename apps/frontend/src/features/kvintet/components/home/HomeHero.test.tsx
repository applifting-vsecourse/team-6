import { render, screen, within } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { HomeHero } from "@/features/kvintet/components/home/HomeHero"
import { InfoBlock } from "@/features/kvintet/components/home/InfoBlock"
import { InfoBlocks } from "@/features/kvintet/components/home/InfoBlocks"

describe("HomeHero", () => {
  it("is one region named by its title, with the eyebrow, text, actions and media", () => {
    render(
      <HomeHero
        eyebrow="YOUR KVINTET · FORMING"
        title="AI at work"
        actions={<button type="button">Open your kvintet</button>}
        media={<div data-testid="media" />}
      >
        <p>Four of five seats are taken.</p>
      </HomeHero>,
    )

    const hero = screen.getByRole("region", { name: "AI at work" })
    expect(within(hero).getByRole("heading", { level: 2, name: "AI at work" })).toBeInTheDocument()
    expect(within(hero).getByText("YOUR KVINTET · FORMING")).toBeInTheDocument()
    expect(within(hero).getByText("Four of five seats are taken.")).toBeInTheDocument()
    expect(within(hero).getByRole("button", { name: "Open your kvintet" })).toBeInTheDocument()
    expect(within(hero).getByTestId("media")).toBeInTheDocument()
  })

  it("puts the media first on a phone and second beside the text on desktop", () => {
    render(
      <HomeHero
        eyebrow="E"
        title="T"
        media={<div data-testid="media" />}
      />,
    )

    expect(screen.getByTestId("media").parentElement).toHaveClass("order-1", "md:order-2")
  })

  it("breaks a very long title instead of widening the page", () => {
    render(
      <HomeHero
        eyebrow="E"
        title={"Superkalifragilistik".repeat(6)}
        media={<div />}
      />,
    )

    expect(screen.getByRole("heading", { level: 2 })).toHaveClass("wrap-anywhere")
  })
})

describe("InfoBlocks", () => {
  it("lists titled blocks without cards", () => {
    render(
      <InfoBlocks>
        <InfoBlock title="Seats">4 of 5 taken</InfoBlock>
        <InfoBlock title="Voting">3 of 4</InfoBlock>
      </InfoBlocks>,
    )

    expect(screen.getByRole("heading", { level: 3, name: "Seats" })).toBeInTheDocument()
    expect(screen.getByText("3 of 4")).toBeInTheDocument()
  })
})
