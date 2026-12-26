import type { ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import type { VenueDetail } from "@/features/venue/api/adminVenueApi"
import { testVenue } from "@/features/venue/lib/testVenue"
import { EMPTY_VENUE, toFormValues } from "@/features/venue/lib/venueForm"

import { VenueForm } from "./VenueForm"

type Json = { json: Record<string, unknown> }
const apiPut = vi.fn<(path: string, options: Json) => Promise<unknown>>()
const apiPost = vi.fn<(path: string, options?: Json) => Promise<unknown>>()

vi.mock("@/lib/api-client", () => ({
  api: {
    put: (path: string, options: Json) => ({ json: () => apiPut(path, options) }),
    post: (path: string, options?: Json) => ({ json: () => apiPost(path, options) }),
  },
}))

const navigate = vi.fn()
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigate,
  Link: ({ children, to }: { children?: ReactNode; to: string }) => <a href={to}>{children}</a>,
}))

const detail: VenueDetail = {
  ...testVenue,
  status: "ACTIVE",
  monthlyFee: 1500,
  partnerFrom: "2026-01-01",
  partnerUntil: null,
  contactName: null,
  contactEmail: null,
  contactPhone: null,
  note: null,
  paused: false,
  endedAt: null,
  month: "2026-12",
  monthNumbers: { suggested: 41, chosen: 9, discountsShown: 27 },
}

const renderForm = (venue?: VenueDetail) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <VenueForm
        venue={venue}
        initialValues={venue ? toFormValues(venue) : EMPTY_VENUE}
      />
    </QueryClientProvider>,
  )

const geocoder = vi.fn<(url: string) => Promise<Response>>()
const findsAddress = (results: unknown[]) =>
  geocoder.mockResolvedValue(new Response(JSON.stringify(results)))

describe("VenueForm (#293)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal("fetch", geocoder)
  })
  afterEach(() => vi.unstubAllGlobals())

  it("counts what is missing on top and says it under each field", async () => {
    renderForm()
    await userEvent.click(screen.getByRole("button", { name: "Save venue" }))

    expect(await screen.findByRole("alert")).toHaveTextContent("3 fields need fixing")
    expect(screen.getByLabelText("Name *")).toHaveAccessibleDescription(/Enter the venue's name/)
    expect(screen.getByLabelText("Address *")).toHaveAccessibleDescription(/Enter the address/)
    expect(screen.getByLabelText("Offer *")).toHaveAccessibleDescription(/Describe what kvintets/)
    expect(apiPost).not.toHaveBeenCalled()
  })

  it("finds the pin of the address, follows the typing in the preview, and saves", async () => {
    findsAddress([{ lat: "50.09214", lon: "14.45071" }])
    apiPost.mockResolvedValue(detail)
    renderForm()

    await userEvent.type(screen.getByLabelText("Name *"), "Hub Letná")
    expect(screen.getByRole("heading", { name: "Hub Letná", hidden: true })).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText("Offer *"), "First meeting free")
    await userEvent.type(screen.getByLabelText("Monthly fee (Kč)"), "1 500")
    // Straight from the address to Save: the form waits for the pin.
    await userEvent.type(screen.getByLabelText("Address *"), "Milady Horákové 1, Praha – Letná")
    await userEvent.click(screen.getByRole("button", { name: "Save venue" }))

    await waitFor(() => expect(apiPost).toHaveBeenCalledTimes(1))
    const [path, options] = apiPost.mock.calls[0]!
    expect(path).toBe("admin/venues")
    expect(options?.json).toMatchObject({
      name: "Hub Letná",
      type: "CAFE",
      latitude: 50.0921,
      longitude: 14.4507,
      offer: "First meeting free",
      monthlyFee: 1500,
      website: null,
      paused: false,
    })
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: "/admin" }))
  })

  it("does not save an address without a pin", async () => {
    findsAddress([])
    renderForm()
    await userEvent.type(screen.getByLabelText("Name *"), "Nowhere")
    await userEvent.type(screen.getByLabelText("Offer *"), "Tea")
    await userEvent.type(screen.getByLabelText("Address *"), "Nowhere 1")
    await userEvent.click(screen.getByRole("button", { name: "Save venue" }))

    await waitFor(() =>
      expect(screen.getByLabelText("Address *")).toHaveAccessibleDescription(
        /couldn't find this address/,
      ),
    )
    expect(apiPost).not.toHaveBeenCalled()
  })

  it("shows the month's numbers when editing, and ends a partnership only when confirmed", async () => {
    renderForm(detail)
    expect(screen.getByText("December – what we report to the partner")).toBeInTheDocument()
    expect(screen.getByText("41")).toBeInTheDocument()

    await userEvent.click(screen.getByRole("button", { name: "End partnership" }))
    expect(apiPost).not.toHaveBeenCalled()
    expect(
      screen.getByRole("alertdialog", { name: "End the partnership with Café Lajka?" }),
    ).toBeInTheDocument()
  })

  it("offers to renew an ended partnership instead of ending it again", () => {
    renderForm({ ...detail, status: "ENDED", endedAt: "2026-11-30T10:00:00.000Z" })

    expect(screen.getByRole("button", { name: "Renew partnership" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "End partnership" })).not.toBeInTheDocument()
  })
})
