import { render, screen, within } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import type { CommonPreferences } from "@/features/kvintet/api/kvintetApi"
import { CommonTimeGrid } from "@/features/kvintet/components/CommonTimeGrid"

const prefs = (overrides: Partial<CommonPreferences>): CommonPreferences => ({
  city: null,
  meetingFrequency: "BIWEEKLY",
  weekdays: true,
  weekends: false,
  mornings: false,
  afternoons: true,
  evenings: true,
  ...overrides,
})

describe("CommonTimeGrid", () => {
  it("labels the columns and rows and says for how many people it holds", () => {
    render(
      <CommonTimeGrid
        prefs={prefs({})}
        peopleCount={5}
      />,
    )

    expect(screen.getByText("Common time")).toBeInTheDocument()
    expect(screen.getByText("for all 5 of you")).toBeInTheDocument()
    for (const name of ["Mornings", "Afternoons", "Evenings"]) {
      expect(screen.getByRole("columnheader", { name })).toBeInTheDocument()
    }
    for (const name of ["Weekdays", "Weekends"]) {
      expect(screen.getByRole("rowheader", { name })).toBeInTheDocument()
    }
  })

  it("marks the common cells and gives each a name a screen reader can read", () => {
    render(
      <CommonTimeGrid
        prefs={prefs({})}
        peopleCount={5}
      />,
    )

    const weekdays = screen.getByRole("row", { name: /Weekdays/ })
    const cells = within(weekdays).getAllByRole("cell")
    expect(cells.map((cell) => cell.getAttribute("data-common"))).toEqual(["false", "true", "true"])
    expect(within(cells[1]!).getByText("Afternoons, Weekdays")).toHaveClass("sr-only")
  })

  it("sums up what is shared in one line", () => {
    render(
      <CommonTimeGrid
        prefs={prefs({})}
        peopleCount={5}
      />,
    )

    expect(
      screen.getByText("afternoons · evenings · weekdays · every two weeks"),
    ).toBeInTheDocument()
  })

  it("draws no common cell and no summary when nothing is shared", () => {
    const { container } = render(
      <CommonTimeGrid
        prefs={prefs({
          weekdays: false,
          afternoons: false,
          evenings: false,
          meetingFrequency: null,
        })}
        peopleCount={3}
      />,
    )

    expect(container.querySelectorAll('[data-common="true"]')).toHaveLength(0)
    expect(screen.queryByTestId("common-time-summary")).not.toBeInTheDocument()
  })

  it("can leave out its own heading when the page already titles the block", () => {
    render(
      <CommonTimeGrid
        prefs={prefs({})}
        peopleCount={5}
        hasHeader={false}
      />,
    )

    expect(screen.queryByText("Common time")).not.toBeInTheDocument()
    expect(screen.queryByText("for all 5 of you")).not.toBeInTheDocument()
    expect(screen.getByRole("columnheader", { name: "Evenings" })).toBeInTheDocument()
  })
})
