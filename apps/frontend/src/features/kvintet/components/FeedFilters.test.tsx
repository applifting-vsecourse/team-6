import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { FeedFilters } from "@/features/kvintet/components/FeedFilters"

const categories = [{ slug: "software-development" }, { slug: "leisure" }]

const renderFilters = (category: string[] = []) => {
  const onCategoryChange = vi.fn()
  render(
    <FeedFilters
      categories={categories}
      category={category}
      onCategoryChange={onCategoryChange}
    />,
  )
  return { onCategoryChange, row: screen.getByRole("group", { name: "Topic" }) }
}

describe("FeedFilters", () => {
  it("lists All first, then the categories, in a named row", () => {
    const { row } = renderFilters()

    expect(
      within(row)
        .getAllByRole("button")
        .map((chip) => chip.textContent),
    ).toEqual(["All", "Software development", "Leisure"])
    expect(within(row).getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true")
  })

  it("has no filter for how often", () => {
    renderFilters()

    expect(screen.queryByRole("group", { name: "How often" })).not.toBeInTheDocument()
  })

  it("marks every picked chip and un-marks All", () => {
    const { row } = renderFilters(["leisure", "software-development"])

    expect(within(row).getByRole("button", { name: "Leisure" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
    expect(within(row).getByRole("button", { name: "Software development" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
    expect(within(row).getByRole("button", { name: "All" })).toHaveAttribute(
      "aria-pressed",
      "false",
    )
  })

  it("adds a chip to the picked ones, removes it again, and clears the row with All", async () => {
    const { onCategoryChange, row } = renderFilters(["leisure"])

    await userEvent.click(within(row).getByRole("button", { name: "Software development" }))
    expect(onCategoryChange).toHaveBeenLastCalledWith(["leisure", "software-development"])

    await userEvent.click(within(row).getByRole("button", { name: "Leisure" }))
    expect(onCategoryChange).toHaveBeenLastCalledWith([])

    await userEvent.click(within(row).getByRole("button", { name: "All" }))
    expect(onCategoryChange).toHaveBeenLastCalledWith([])
  })
})
