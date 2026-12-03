import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, within } from "@testing-library/react"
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
  it("starts with two rows that cannot be removed, adds up to five", async () => {
    const user = userEvent.setup()
    renderSheet()

    expect(screen.queryByRole("button", { name: /Remove time/ })).not.toBeInTheDocument()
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

  it("treats a cleared time as an incomplete row instead of throwing", async () => {
    const user = userEvent.setup()
    renderSheet()

    // Pick a day in both rows, then clear the first row's time.
    for (let row = 0; row < 2; row++) {
      await user.click(screen.getAllByRole("button", { name: "Pick a day" })[0]!)
      const day = within(await screen.findByRole("grid"))
        .getAllByRole("button")
        .find((button) => !button.hasAttribute("disabled"))
      await user.click(day!)
      await user.keyboard("{Escape}")
    }
    await user.clear(screen.getByLabelText("Time 1"))
    await user.click(screen.getByRole("button", { name: "Post poll" }))

    expect(await screen.findByText("Pick a day and a time for every row.")).toBeInTheDocument()
    expect(apiPost).not.toHaveBeenCalled()
  })
})
