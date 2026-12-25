import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { BillingSection } from "./BillingSection"

const { apiGet } = vi.hoisted(() => ({ apiGet: vi.fn() }))
vi.mock("@/lib/api-client", () => ({ api: { get: apiGet, post: vi.fn() } }))

const json = (body: unknown) => ({ json: () => Promise.resolve(body) })

const renderSection = (status: unknown) => {
  apiGet.mockReturnValue(json({ trialEndsAt: null, ...(status as object) }))
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <BillingSection />
    </QueryClientProvider>,
  )
}

const subscription = (over: object = {}) => ({
  status: "active",
  periodEnd: "2027-01-10T10:00:00.000Z",
  cancelAtPeriodEnd: false,
  ...over,
})

describe("BillingSection", () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it("is not shown while payments are off", async () => {
    const { container } = renderSection({
      enabled: false,
      hasAccess: true,
      via: null,
      subscription: null,
    })

    await vi.waitFor(() => expect(apiGet).toHaveBeenCalledWith("me/billing"))
    await vi.waitFor(() => expect(container).toBeEmptyDOMElement())
  })

  it("tells a trial user when the free month ends and still offers to subscribe (#256)", async () => {
    renderSection({
      enabled: true,
      hasAccess: true,
      via: "trial",
      subscription: null,
      trialEndsAt: "2027-01-10T10:00:00.000Z",
    })

    expect(await screen.findByText(/You have a free month until/)).toHaveTextContent("2027")
    expect(screen.getByRole("button", { name: "Subscribe" })).toBeInTheDocument()
  })

  it("offers to subscribe to someone without access", async () => {
    renderSection({ enabled: true, hasAccess: false, via: null, subscription: null })

    expect(await screen.findByRole("button", { name: "Subscribe" })).toBeInTheDocument()
  })

  it("shows the renewal date and the portal to a subscriber", async () => {
    renderSection({
      enabled: true,
      hasAccess: true,
      via: "subscription",
      subscription: subscription(),
    })

    expect(await screen.findByText(/renews on/)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Manage subscription" })).toBeInTheDocument()
  })

  it("says a cancelled subscription lasts until the period ends", async () => {
    renderSection({
      enabled: true,
      hasAccess: true,
      via: "subscription",
      subscription: subscription({ cancelAtPeriodEnd: true }),
    })

    expect(await screen.findByText(/is cancelled/)).toBeInTheDocument()
  })

  it("asks to update the card after a failed payment", async () => {
    renderSection({
      enabled: true,
      hasAccess: false,
      via: null,
      subscription: subscription({ status: "past_due" }),
    })

    expect(await screen.findByText(/did not go through/)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Manage subscription" })).toBeInTheDocument()
  })

  it("tells a student they use it for free, with nothing to buy", async () => {
    renderSection({ enabled: true, hasAccess: true, via: "student", subscription: null })

    expect(await screen.findByText(/for free as a confirmed student/)).toBeInTheDocument()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  it("tells a team account it uses Kvintet for free, with nothing to buy (#254)", async () => {
    renderSection({ enabled: true, hasAccess: true, via: "free", subscription: null })

    expect(await screen.findByText(/for free as part of the Kvintet team/)).toBeInTheDocument()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  it("does not ask a team account with a failing old subscription to update the card", async () => {
    renderSection({
      enabled: true,
      hasAccess: true,
      via: "free",
      subscription: {
        status: "past_due",
        periodEnd: "2027-01-10T12:00:00Z",
        cancelAtPeriodEnd: false,
      },
    })

    expect(await screen.findByText(/for free as part of the Kvintet team/)).toBeInTheDocument()
    expect(screen.queryByText(/did not go through/)).not.toBeInTheDocument()
    // The row can still charge the card, so cancelling it stays possible.
    expect(screen.getByRole("button", { name: "Manage subscription" })).toBeInTheDocument()
  })
})
