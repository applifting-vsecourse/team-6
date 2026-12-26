import type { ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { stubMatchMedia } from "@/test/matchMedia"

import type { VenueOverview, VenueRowData } from "@/features/venue/api/adminVenueApi"
import { testVenue } from "@/features/venue/lib/testVenue"

import { AdminVenues } from "./AdminVenues"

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
  Link: ({
    children,
    to,
    "aria-label": label,
  }: {
    children?: ReactNode
    to: string
    "aria-label"?: string
  }) => (
    <a
      href={to}
      aria-label={label}
    >
      {children}
    </a>
  ),
}))

const row = (over: Partial<VenueRowData>): VenueRowData => ({
  ...testVenue,
  status: "ACTIVE",
  monthlyFee: 1500,
  partnerFrom: null,
  partnerUntil: null,
  contactName: null,
  contactEmail: null,
  contactPhone: null,
  note: null,
  paused: false,
  endedAt: null,
  numbers: { suggested: 41, chosen: 9, discountsShown: 27 },
  ...over,
})

const overview: VenueOverview = {
  venues: [
    row({}),
    row({ id: "v2", name: "Čajovna U Sovy", status: "PAUSED", paused: true }),
    row({ id: "v3", name: "Bistro Vltava", status: "ENDED", endedAt: "2026-11-30T10:00:00.000Z" }),
  ],
  summary: {
    active: 1,
    paused: 1,
    ended: 1,
    suggestedThisMonth: 100,
    kvintetsThisMonth: 29,
    chosenThisMonth: 21,
    monthlyIncome: 1500,
  },
}

const renderVenues = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <AdminVenues />
    </QueryClientProvider>,
  )

describe("AdminVenues (#293)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    stubMatchMedia(false)
    apiGet.mockResolvedValue(overview)
    apiPost.mockResolvedValue(undefined)
  })

  it("sums up the partners and lists them with what can be done", async () => {
    renderVenues()

    expect(await screen.findByText("1 paused · 1 ended")).toBeInTheDocument()
    expect(screen.getByText("to 29 kvintets with a set date")).toBeInTheDocument()
    expect(screen.getByText("21% of suggestions")).toBeInTheDocument()
    expect(screen.getByText(/^per month · .*1,500.* each$/)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Pause Café Lajka" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Resume Čajovna U Sovy" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Renew Bistro Vltava" })).toBeInTheDocument()
    expect(screen.getByText("Ended November 30, 2026")).toBeInTheDocument()
  })

  it("pauses only after the dialog explains what happens", async () => {
    renderVenues()
    await userEvent.click(await screen.findByRole("button", { name: "Pause Café Lajka" }))
    const dialog = screen.getByRole("dialog", { name: "Pause Café Lajka?" })
    expect(within(dialog).getAllByRole("listitem")).toHaveLength(4)
    expect(apiPost).not.toHaveBeenCalled()

    await userEvent.click(within(dialog).getByRole("button", { name: "Pause venue" }))
    expect(apiPost).toHaveBeenCalledWith("admin/venues/v1/pause", undefined)
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument())
  })
})
