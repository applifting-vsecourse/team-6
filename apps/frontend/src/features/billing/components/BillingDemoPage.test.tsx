import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { BillingDemoPage } from "./BillingDemoPage"

const { apiGet, apiPut } = vi.hoisted(() => ({ apiGet: vi.fn(), apiPut: vi.fn() }))
vi.mock("@/lib/api-client", () => ({ api: { get: apiGet, put: apiPut } }))

const assign = vi.fn()

const subscription = (over: object = {}) => ({
  status: "active",
  periodEnd: "2027-12-27T10:00:00.000Z",
  cancelAtPeriodEnd: false,
  ...over,
})

const renderPage = (shown: ReturnType<typeof subscription> | null) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <BillingDemoPage
        status={{
          enabled: true,
          hasAccess: false,
          via: null,
          subscription: shown,
          trialEndsAt: null,
          demo: true,
        }}
        returnTo="/kvintet/feed"
      />
    </QueryClientProvider>,
  )

const buttons = () => screen.getAllByRole("button").map((b) => b.textContent)

describe("BillingDemoPage", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.stubGlobal("location", { ...window.location, assign })
    apiGet.mockReturnValue({ json: () => Promise.resolve({ amount: 990, currency: "CZK" }) })
  })

  afterEach(() => vi.unstubAllGlobals())

  it("simulates the payment, says it is a demo, and goes back", async () => {
    apiPut.mockResolvedValue(new Response(null, { status: 204 }))
    renderPage(null)

    expect(screen.getByText(/no money/i)).toBeInTheDocument()
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: "Simulate payment" }))

    expect(apiPut).toHaveBeenCalledWith("me/billing/demo", { json: { state: "ACTIVE" } })
    await vi.waitFor(() => expect(assign).toHaveBeenCalledWith("/kvintet/feed"))
  })

  it("stays when the change fails", async () => {
    apiPut.mockRejectedValue(new Error("down"))
    renderPage(null)

    await userEvent.click(screen.getByRole("button", { name: "Simulate payment" }))

    await vi.waitFor(() =>
      expect(screen.getByRole("button", { name: "Simulate payment" })).toBeEnabled(),
    )
    expect(assign).not.toHaveBeenCalled()
  })

  it("offers what each state can do next", () => {
    const { unmount } = renderPage(subscription())
    expect(buttons()).toEqual([
      "Cancel subscription",
      "Simulate a failed payment",
      "Start over, unpaid",
      "Back without a change",
    ])
    unmount()
    const cancelled = renderPage(subscription({ cancelAtPeriodEnd: true }))
    expect(buttons()[0]).toBe("Renew subscription")
    cancelled.unmount()
    renderPage(subscription({ status: "past_due" }))
    expect(buttons()[0]).toBe("Simulate payment")
  })
})
