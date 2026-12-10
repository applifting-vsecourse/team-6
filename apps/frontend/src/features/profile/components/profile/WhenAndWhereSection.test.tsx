import type { ReactNode } from "react"
import { render, screen, within } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { makeProfile } from "@/test/fixtures"

import { WhenAndWhereSection } from "./WhenAndWhereSection"

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    to,
    search,
    className,
  }: {
    children?: ReactNode
    to: string
    search?: { page: string; from?: string }
    className?: string
  }) => (
    <a
      href={search ? `${to}?${new URLSearchParams(search)}` : to}
      className={className}
    >
      {children}
    </a>
  ),
}))

describe("WhenAndWhereSection", () => {
  const row = (label: string) => screen.getByText(label).closest("div")!.parentElement!

  it("shows days, time and place, each in a row with its own edit link", () => {
    render(<WhenAndWhereSection profile={makeProfile()} />)

    expect(screen.getByRole("heading", { name: "When and where" })).toBeInTheDocument()
    expect(row("Days")).toHaveTextContent("Weekdays")
    expect(row("Time of day")).toHaveTextContent("Evenings")
    expect(row("Place")).toHaveTextContent("Prague, within 10 km")
    expect(within(row("Place")).getByRole("link", { name: "Edit" })).toHaveAttribute(
      "href",
      "/onboarding?page=place&from=profile",
    )
  })

  it("says so for every answer that is missing", () => {
    render(<WhenAndWhereSection profile={null} />)

    expect(screen.getAllByText("No preferences set yet")).toHaveLength(3)
  })
})
