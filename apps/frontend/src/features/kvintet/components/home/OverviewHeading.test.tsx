import { render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import i18n from "@/i18n"

import { OverviewHeading } from "@/features/kvintet/components/home/OverviewHeading"

describe("OverviewHeading", () => {
  afterEach(() => i18n.changeLanguage("en"))

  it("addresses the person in the vocative in Czech", async () => {
    await i18n.changeLanguage("cs")
    render(<OverviewHeading firstName="Lenka" />)

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Ahoj, Lenko")
  })

  it("greets the person by first name in the only h1", () => {
    render(<OverviewHeading firstName="Jana" />)

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1)
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Hi, Jana")
  })

  it("greets without a name when there is none", () => {
    render(<OverviewHeading />)

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/^Hi$/)
  })

  it("writes the subtitle under it", () => {
    render(
      <OverviewHeading
        firstName="Jana"
        subtitle="Your kvintet is forming."
      />,
    )

    expect(screen.getByText("Your kvintet is forming.")).toBeInTheDocument()
  })
})
