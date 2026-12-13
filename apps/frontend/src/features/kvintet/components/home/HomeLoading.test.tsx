import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { HomeLoading } from "@/features/kvintet/components/home/HomeLoading"

describe("HomeLoading", () => {
  it("announces that Home is loading, with no heading of its own", () => {
    render(<HomeLoading />)

    expect(screen.getByRole("status")).toHaveTextContent("Getting your home ready")
    expect(screen.queryByRole("heading")).not.toBeInTheDocument()
  })
})
