import type { ReactNode } from "react"
import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { TagSection } from "./TagSection"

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

describe("TagSection", () => {
  it.each([
    ["teach", "I can teach"],
    ["learn", "I want to learn"],
    ["interests", "I'm interested in"],
  ] as const)("lists the %s tags by name and links to their own page", (kind, title) => {
    render(
      <TagSection
        kind={kind}
        tags={[
          { id: "t-1", slug: "excel" },
          { id: "t-2", slug: "social-media" },
        ]}
      />,
    )

    expect(screen.getByRole("heading", { name: title })).toBeInTheDocument()
    expect(screen.getByText("Excel")).toBeInTheDocument()
    expect(screen.getByText("Social media")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Edit" })).toHaveAttribute(
      "href",
      `/onboarding?page=${kind}&from=profile`,
    )
  })

  it("says so when there are none", () => {
    render(
      <TagSection
        kind="teach"
        tags={[]}
      />,
    )

    expect(screen.getByText("Nothing added yet")).toBeInTheDocument()
  })
})
