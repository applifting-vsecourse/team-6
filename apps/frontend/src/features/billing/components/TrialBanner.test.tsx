import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { TrialBanner } from "./TrialBanner"

const { apiGet } = vi.hoisted(() => ({ apiGet: vi.fn() }))
vi.mock("@/lib/api-client", () => ({ api: { get: apiGet } }))

const renderBanner = (status: object) => {
  apiGet.mockReturnValue({
    json: () => Promise.resolve({ enabled: true, hasAccess: true, subscription: null, ...status }),
  })
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <TrialBanner />
    </QueryClientProvider>,
  )
}

describe("TrialBanner (#256)", () => {
  it("says the month is free and until when", async () => {
    renderBanner({ via: "trial", trialEndsAt: "2027-01-10T10:00:00.000Z" })

    expect(await screen.findByRole("status")).toHaveTextContent(
      /You have a free month: .*January 10, 2027/,
    )
  })

  it("is not shown to anyone else", async () => {
    const { container } = renderBanner({ via: "student", trialEndsAt: null })

    await vi.waitFor(() => expect(apiGet).toHaveBeenCalled())
    expect(container).toBeEmptyDOMElement()
  })
})
