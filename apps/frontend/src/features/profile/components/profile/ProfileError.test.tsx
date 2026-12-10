import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HTTPError } from "ky"
import { describe, expect, it, vi } from "vitest"

import { ProfileError } from "./ProfileError"

describe("ProfileError", () => {
  it("offers to try again", async () => {
    const onRetry = vi.fn()
    render(
      <ProfileError
        error={new Error("Server error")}
        onRetry={onRetry}
      />,
    )

    expect(screen.getByText("Couldn't load profile")).toBeInTheDocument()
    expect(screen.getByText("An unexpected error occurred.")).toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: "Try again" }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it("translates the server's error code", () => {
    const error = Object.assign(Object.create(HTTPError.prototype) as HTTPError, {
      data: { code: "unauthorized" },
    })
    render(
      <ProfileError
        error={error}
        onRetry={vi.fn()}
      />,
    )

    expect(screen.getByText("You need to sign in first.")).toBeInTheDocument()
  })
})
