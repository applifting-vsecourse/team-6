import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HTTPError } from "ky"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { queryClient } from "@/config/react-query"
import { closePaywall, isPaywallError } from "@/lib/paywall"

import { PaywallDialog } from "./PaywallDialog"

const { apiGet, apiPost } = vi.hoisted(() => ({ apiGet: vi.fn(), apiPost: vi.fn() }))
vi.mock("@/lib/api-client", () => ({ api: { get: apiGet, post: apiPost } }))
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}))

const json = (body: unknown) => ({ json: () => Promise.resolve(body) })

const apiError = (code: string) =>
  Object.assign(Object.create(HTTPError.prototype) as HTTPError, { data: { code } })

const mockBilling = (isDemo: boolean) =>
  apiGet.mockImplementation((path: string) =>
    json(
      path === "billing/price"
        ? { amount: 149, currency: "CZK" }
        : {
            enabled: true,
            hasAccess: false,
            via: null,
            subscription: null,
            trialEndsAt: null,
            demo: isDemo,
          },
    ),
  )

const renderDialog = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <PaywallDialog />
    </QueryClientProvider>,
  )

// A mutation the way a feature runs one: through the app's query client.
const failMutation = (error: Error) =>
  act(() =>
    queryClient
      .getMutationCache()
      .build(queryClient, { mutationFn: () => Promise.reject(error) })
      .execute(undefined)
      .catch(() => undefined),
  )

describe("PaywallDialog", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mockBilling(false)
  })

  afterEach(() => {
    act(closePaywall)
    vi.unstubAllGlobals()
  })

  it("opens with the price when the server answers subscription_required", async () => {
    renderDialog()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()

    await failMutation(apiError("subscription_required"))

    expect(await screen.findByRole("dialog")).toBeInTheDocument()
    expect(await screen.findByText(/149/)).toBeInTheDocument()
    expect(apiGet).toHaveBeenCalledWith("billing/price")
    expect(screen.getByRole("link", { name: "I'm a student: free" })).toHaveAttribute(
      "href",
      "/profile",
    )
  })

  it("stays closed for other errors", async () => {
    renderDialog()

    await failMutation(apiError("kvintet_not_open"))

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("sends the person to Stripe Checkout and back to the same page", async () => {
    const user = userEvent.setup()
    const assign = vi.fn()
    vi.stubGlobal("location", { ...window.location, href: "http://app/kvintet/feed", assign })
    apiPost.mockReturnValue(json({ url: "https://checkout.stripe.com/c/pay/cs_test" }))
    renderDialog()
    await failMutation(apiError("subscription_required"))

    await user.click(await screen.findByRole("button", { name: "Subscribe" }))

    expect(apiPost).toHaveBeenCalledWith("auth/subscription/upgrade", {
      json: expect.objectContaining({
        plan: "yearly",
        successUrl: "http://app/kvintet/feed",
        cancelUrl: "http://app/kvintet/feed",
      }) as unknown,
    })
    await vi.waitFor(() =>
      expect(assign).toHaveBeenCalledWith("https://checkout.stripe.com/c/pay/cs_test"),
    )
  })

  it("sends a demo account to the simulated payment, never to Stripe", async () => {
    const assign = vi.fn()
    vi.stubGlobal("location", { ...window.location, href: "http://app/kvintet/feed", assign })
    mockBilling(true)
    renderDialog()
    await failMutation(apiError("subscription_required"))

    await userEvent.click(await screen.findByRole("button", { name: "Subscribe" }))

    await vi.waitFor(() =>
      expect(assign).toHaveBeenCalledWith(
        "/billing-demo?returnTo=http%3A%2F%2Fapp%2Fkvintet%2Ffeed",
      ),
    )
    expect(apiPost).not.toHaveBeenCalled()
  })
})

describe("isPaywallError", () => {
  it("knows the paywall code only", () => {
    expect(isPaywallError(apiError("subscription_required"))).toBe(true)
    expect(isPaywallError(apiError("forbidden"))).toBe(false)
    expect(isPaywallError(new Error("subscription_required"))).toBe(false)
  })
})
