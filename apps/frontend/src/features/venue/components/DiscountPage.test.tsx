import type { ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { testPlace } from "@/features/venue/lib/testVenue"

import { DiscountPage } from "./DiscountPage"

vi.mock("@blobatar/react/gaze", () => ({ useGaze: () => ({ ref: vi.fn() }) }))
vi.mock("@/components/Seo", () => ({ Seo: () => null }))

type Json = { json: unknown }
const apiGet = vi.fn<(path: string) => Promise<unknown>>()
const apiPut = vi.fn<(path: string, options: Json) => Promise<unknown>>()
const apiPost = vi.fn<(path: string, options?: Json) => Promise<unknown>>()

// Like ky: the request can be awaited as it is, or read with .json().
const request = (body: Promise<unknown>) => Object.assign(body, { json: () => body })

vi.mock("@/lib/api-client", () => ({
  api: {
    get: (path: string) => request(apiGet(path)),
    put: (path: string, options: Json) => request(apiPut(path, options)),
    post: (path: string, options?: Json) => request(apiPost(path, options)),
  },
}))

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => vi.fn(),
  Link: ({ children, to }: { children?: ReactNode; to: string }) => <a href={to}>{children}</a>,
}))

const renderPage = (from?: "chat") =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <DiscountPage
        placeId={3}
        from={from}
        holder={{ name: "Jana Nováková", seed: "jana", kvintetTitle: "AI at work" }}
      />
    </QueryClientProvider>,
  )

const COUNTED = "kvintets/mine/places/3/discount-shown"

describe("DiscountPage (#293)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    apiPost.mockResolvedValue(undefined)
  })

  it("shows the ticket with a live time on the meeting day, and counts it", async () => {
    apiGet.mockResolvedValue(testPlace({ status: "AGREED", isDiscountOpen: true }))
    renderPage()

    expect(await screen.findByRole("heading", { name: "Café Lajka" })).toBeInTheDocument()
    expect(screen.getByText("Jana Nováková")).toBeInTheDocument()
    expect(screen.getByText(/^Today, /)).toBeInTheDocument()
    expect(screen.getByText(/Live time/)).toBeInTheDocument()
    await waitFor(() => expect(apiPost).toHaveBeenCalledWith(COUNTED, undefined))
  })

  it("says when it opens on any other day, and counts nothing", async () => {
    apiGet.mockResolvedValue(testPlace({ status: "AGREED" }))
    renderPage()

    expect(await screen.findByText("The discount opens on the meeting day.")).toBeInTheDocument()
    expect(screen.queryByText(/Live time/)).not.toBeInTheDocument()
    expect(apiPost).not.toHaveBeenCalled()
  })

  it.each([
    [undefined, "← Back to kvintet", "/kvintet"],
    ["chat", "← Back to chat", "/kvintet/messages"],
  ] as const)("leads back where it was opened from (%s)", async (from, back, href) => {
    apiGet.mockResolvedValue(testPlace({ status: "AGREED", isDiscountOpen: true }))
    renderPage(from)

    expect(await screen.findByRole("link", { name: back })).toHaveAttribute("href", href)
    expect(screen.getByRole("link", { name: "Close" })).toHaveAttribute("href", href)
  })

  it("shows no discount for a place the group has not agreed on", async () => {
    apiGet.mockResolvedValue(testPlace())
    renderPage()

    expect(await screen.findByText(/has not agreed on this place/)).toBeInTheDocument()
    expect(screen.queryByText("−15 % on drinks")).not.toBeInTheDocument()
  })
})
