import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { BillingSection } from "./BillingSection"

const { apiGet, apiPost } = vi.hoisted(() => ({ apiGet: vi.fn(), apiPost: vi.fn() }))
vi.mock("@/lib/api-client", () => ({ api: { get: apiGet, post: apiPost } }))

const json = (body: unknown) => ({ json: () => Promise.resolve(body) })

const yearly = () => json({ amount: 990, currency: "CZK" })

const renderSection = (status: object, price: () => unknown = yearly) => {
  apiGet.mockImplementation((path: string) =>
    path === "billing/price" ? price() : json({ trialEndsAt: null, ...status }),
  )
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

const none = { enabled: true, hasAccess: false, via: null, subscription: null }
const subscribed = {
  enabled: true,
  hasAccess: true,
  via: "subscription",
  subscription: subscription(),
}
const STATES = {
  none,
  trial: { ...none, hasAccess: true, via: "trial", trialEndsAt: "2027-01-10T10:00:00.000Z" },
  active: subscribed,
  cancelled: { ...subscribed, subscription: subscription({ cancelAtPeriodEnd: true }) },
  paymentFailed: { ...none, subscription: subscription({ status: "past_due" }) },
  ended: { ...none, subscription: subscription({ status: "canceled" }) },
  student: { ...none, hasAccess: true, via: "student" },
  free: { ...none, hasAccess: true, via: "free" },
}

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

  // Figma B1: what each state shows besides its text (#289).
  it.each([
    { state: "none", pill: null, hasPrice: true, hasDetails: false, button: "Subscribe" },
    { state: "trial", pill: "Free month", hasPrice: false, hasDetails: false, button: "Subscribe" },
    {
      state: "active",
      pill: "Active",
      hasPrice: false,
      hasDetails: true,
      button: "Manage subscription",
    },
    {
      state: "cancelled",
      pill: "Cancelled",
      hasPrice: false,
      hasDetails: true,
      button: "Manage subscription",
    },
    {
      state: "paymentFailed",
      pill: "Payment failed",
      hasPrice: false,
      hasDetails: false,
      button: "Manage subscription",
    },
    { state: "ended", pill: "Ended", hasPrice: true, hasDetails: false, button: "Subscribe" },
    { state: "student", pill: "Free – student", hasPrice: false, hasDetails: false, button: null },
    { state: "free", pill: "Free – team", hasPrice: false, hasDetails: false, button: null },
  ] as const)(
    "matches the Figma card: $state",
    async ({ state, pill, hasPrice, hasDetails, button }) => {
      const { container } = renderSection(STATES[state])

      // The skeleton stands in for the status text while it loads.
      await vi.waitFor(() => {
        expect(container.querySelector("p")).toBeInTheDocument()
        expect(container.querySelector("[data-slot=skeleton]")).not.toBeInTheDocument()
      })

      expect(container.querySelector("[data-slot=badge]")?.textContent ?? null).toBe(pill)
      expect(Boolean(screen.queryByText("a year · cancel any time"))).toBe(hasPrice)
      expect(Boolean(screen.queryByText(/990/))).toBe(hasPrice)
      expect(Boolean(screen.queryByText(/Invoices, card and company details/))).toBe(hasDetails)
      expect(screen.queryByRole("button")?.textContent ?? null).toBe(button)
      // Only managing a healthy subscription is the quiet button.
      if (button) {
        expect(screen.getByRole("button")).toHaveAttribute(
          "data-variant",
          state === "active" || state === "cancelled" ? "outline" : "default",
        )
      }
    },
  )

  it("keeps the title and offers to try again when the status does not load", async () => {
    apiGet.mockReturnValue({ json: () => Promise.reject(new Error("down")) })
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <BillingSection />
      </QueryClientProvider>,
    )

    expect(await screen.findByRole("button", { name: "Try again" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Subscription" })).toBeInTheDocument()
  })

  it("still offers to subscribe when the price does not load", async () => {
    renderSection(none, () => ({ json: () => Promise.reject(new Error("stripe down")) }))

    expect(await screen.findByRole("button", { name: "Subscribe" })).toBeEnabled()
    await vi.waitFor(() => expect(document.querySelector("[data-slot=skeleton]")).toBeNull())
    expect(screen.queryByText("a year · cancel any time")).not.toBeInTheDocument()
  })

  it("says the payment page is opening and takes no second click", async () => {
    apiPost.mockReturnValue({ json: () => new Promise(() => undefined) })
    renderSection(none)

    await userEvent.click(await screen.findByRole("button", { name: "Subscribe" }))

    expect(await screen.findByRole("button", { name: "Opening the payment page…" })).toBeDisabled()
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
