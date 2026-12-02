import type { ReactNode } from "react"
import { render, screen, within } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { ProfileNotFinishedHome } from "@/features/kvintet/components/home/ProfileNotFinishedHome"

vi.mock("@blobatar/react/gaze", () => ({ useGaze: () => ({ ref: vi.fn() }) }))
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children?: ReactNode; to: string }) => <a href={to}>{children}</a>,
}))

describe("ProfileNotFinishedHome", () => {
  it("sends the person on to finish the profile", () => {
    render(<ProfileNotFinishedHome seed="jana" />)

    expect(screen.getByRole("link", { name: "Finish profile" })).toHaveAttribute(
      "href",
      "/onboarding",
    )
  })

  it("lists the three steps and marks only the first as done", () => {
    render(<ProfileNotFinishedHome seed="jana" />)

    const steps = within(screen.getByRole("list", { name: "Finish your profile" }))
    expect(steps.getAllByRole("listitem")).toHaveLength(3)
    expect(steps.getByText("Your role").closest("li")).toHaveTextContent("Done")
    expect(steps.getByText("Your days and times").closest("li")).toHaveTextContent("About 1 minute")
    expect(steps.getByText("Your expectations").closest("li")).not.toHaveTextContent("Done")
  })

  it("explains the three ideas of Kvintet below the hero", () => {
    render(<ProfileNotFinishedHome seed="jana" />)

    for (const title of ["Matched by topic", "Five seats, no more", "Meets when it suits you"]) {
      expect(screen.getByRole("heading", { level: 3, name: title })).toBeInTheDocument()
    }
  })
})
