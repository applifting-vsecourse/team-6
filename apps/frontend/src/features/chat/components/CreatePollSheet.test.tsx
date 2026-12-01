import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { CreatePollSheet } from "./CreatePollSheet"

const { apiPost } = vi.hoisted(() => ({ apiPost: vi.fn() }))
vi.mock("@/lib/api-client", () => ({ api: { post: apiPost } }))

const renderSheet = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CreatePollSheet
        kvintetId="k1"
        isOpen
        onOpenChange={vi.fn()}
      />
    </QueryClientProvider>,
  )

describe("CreatePollSheet", () => {
  it("starts with two rows, adds up to five and never removes below two", async () => {
    const user = userEvent.setup()
    renderSheet()

    expect(screen.getAllByRole("button", { name: /Remove time/ })).toHaveLength(2)
    for (const button of screen.getAllByRole("button", { name: /Remove time/ })) {
      expect(button).toBeDisabled()
    }
    for (let i = 0; i < 3; i++) await user.click(screen.getByRole("button", { name: "Add a time" }))

    expect(screen.getAllByRole("button", { name: /Remove time/ })).toHaveLength(5)
    expect(screen.queryByRole("button", { name: "Add a time" })).not.toBeInTheDocument()
  })

  it("asks for a day in every row instead of sending an incomplete poll", async () => {
    const user = userEvent.setup()
    renderSheet()

    await user.click(screen.getByRole("button", { name: "Post poll" }))

    expect(await screen.findByText("Pick a day and a time for every row.")).toBeInTheDocument()
    expect(apiPost).not.toHaveBeenCalled()
  })
})
