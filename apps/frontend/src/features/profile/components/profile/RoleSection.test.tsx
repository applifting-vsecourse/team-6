import type { ReactNode } from "react"
import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { makeProfile } from "@/test/fixtures"

import { RoleSection } from "./RoleSection"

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

describe("RoleSection", () => {
  it("shows the field and the role, with an edit link to its onboarding page", () => {
    render(<RoleSection profile={makeProfile()} />)

    expect(screen.getByRole("heading", { name: "My role" })).toBeInTheDocument()
    expect(screen.getByText("Marketing & sales · Marketing Specialist")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Edit" })).toHaveAttribute(
      "href",
      "/onboarding?page=role&from=profile",
    )
  })

  it("says so when there is no role", () => {
    render(<RoleSection profile={makeProfile({ roles: [], position: null })} />)

    expect(screen.getByText("No role added yet")).toBeInTheDocument()
  })
})
