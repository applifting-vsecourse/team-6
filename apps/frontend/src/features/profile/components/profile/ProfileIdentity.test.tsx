import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { makeProfile } from "@/test/fixtures"

import { ProfileIdentity } from "./ProfileIdentity"

vi.mock("@blobatar/react/gaze", () => ({ useGaze: () => ({ ref: vi.fn() }) }))

describe("ProfileIdentity", () => {
  const identity = { name: "Jana Nováková", username: "jana.novakova", seed: "jana.novakova" }

  it("shows the name, the username with the role, and a face with an accessible title", () => {
    const { container } = render(
      <ProfileIdentity
        {...identity}
        profile={makeProfile()}
      />,
    )

    expect(screen.getByRole("heading", { level: 1, name: "Jana Nováková" })).toBeInTheDocument()
    expect(screen.getByText("@jana.novakova · Marketing Specialist")).toBeInTheDocument()
    // It stands alone, so it needs a title of its own.
    expect(container.querySelector("[data-slot=avatar] title")).toHaveTextContent("Jana Nováková")
  })

  it("labels the position when the profile has no roles", () => {
    render(
      <ProfileIdentity
        {...identity}
        profile={makeProfile({ roles: [], position: "qa-engineer" })}
      />,
    )

    expect(screen.getByText(/@jana.novakova · QA/)).toBeInTheDocument()
    expect(screen.queryByText(/qa-engineer/)).not.toBeInTheDocument()
  })
})
