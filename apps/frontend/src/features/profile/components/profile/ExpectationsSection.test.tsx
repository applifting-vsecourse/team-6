import type { ReactNode } from "react"
import { render, screen, within } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { makeProfile } from "@/test/fixtures"

import { ExpectationsSection } from "./ExpectationsSection"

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

describe("ExpectationsSection", () => {
  const row = (label: string) => screen.getByText(label).closest("div")!.parentElement!

  it("shows expectations, frequency and note, each in a row with its own edit link", () => {
    render(
      <ExpectationsSection
        profile={makeProfile({
          expectations: ["learn_new", "share_knowledge"],
          note: "I bring my dog",
        })}
      />,
    )

    expect(screen.getByText("Learn something new · Share what I know")).toBeInTheDocument()
    expect(row("How often")).toHaveTextContent("Every two weeks")
    expect(row("Note")).toHaveTextContent("I bring my dog")
    expect(within(row("Note")).getByRole("link", { name: "Edit" })).toHaveAttribute(
      "href",
      "/onboarding?page=note&from=profile",
    )
  })

  it("says so for every answer that is missing", () => {
    render(<ExpectationsSection profile={null} />)

    expect(screen.getAllByText("Nothing added yet")).toHaveLength(2)
    expect(screen.getByText("No preferences set yet")).toBeInTheDocument()
  })
})
