import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { OverviewHeading } from "@/features/kvintet/components/home/OverviewHeading"

describe("OverviewHeading", () => {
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
