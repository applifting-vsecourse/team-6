import type { ReactNode } from "react"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { HomeError } from "@/features/kvintet/components/home/HomeError"

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children?: ReactNode; to: string }) => <a href={to}>{children}</a>,
}))

describe("HomeError", () => {
  it("says what went wrong and lets the person try again", async () => {
    const onRetry = vi.fn()
    render(<HomeError onRetry={onRetry} />)

    expect(screen.getByRole("alert")).toHaveTextContent("We couldn't load your home page")
    await userEvent.click(screen.getByRole("button", { name: "Try again" }))

    expect(onRetry).toHaveBeenCalledOnce()
  })

  it("offers the kvintet feed, which loads separately", () => {
    render(<HomeError onRetry={vi.fn()} />)

    expect(screen.getByRole("link", { name: "Open the kvintet feed" })).toHaveAttribute(
      "href",
      "/kvintet/feed",
    )
  })

  it("gives three hints under the hero", () => {
    render(<HomeError onRetry={vi.fn()} />)

    for (const title of ["Check your connection", "Browse the kvintet feed", "Still stuck?"]) {
      expect(screen.getByRole("heading", { level: 3, name: title })).toBeInTheDocument()
    }
  })
})
