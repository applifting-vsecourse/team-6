import type { ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { stubMatchMedia } from "@/test/matchMedia"

import type { WhereToMeet as Card } from "@/features/venue/api/placeApi"
import { testPlace, testVenue } from "@/features/venue/lib/testVenue"

import { WhereToMeet } from "./WhereToMeet"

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
    search,
  }: {
    children?: ReactNode
    to: string
    search?: Record<string, string>
  }) => <a href={search ? `${to}?${new URLSearchParams(search)}` : to}>{children}</a>,
}))

const card = (over: Partial<Card> = {}): Card => ({
  meeting: { startsAt: "2026-10-29T17:00:00.000Z", isFirst: true },
  venue: testVenue,
  hidden: null,
  place: null,
  missingLocation: null,
  ...over,
})

const onSuggested = vi.fn()
const renderCard = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <WhereToMeet
        kvintetId="k1"
        onSuggested={onSuggested}
      />
    </QueryClientProvider>,
  )

describe("WhereToMeet (#293)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    stubMatchMedia(false)
  })

  it.each([
    ["no date is set", card({ meeting: null, venue: null })],
    ["no partner fits", card({ venue: null })],
  ])("shows no card when %s", async (_when, data) => {
    apiGet.mockResolvedValue(data)
    const { container } = renderCard()

    await waitFor(() => expect(apiGet).toHaveBeenCalledWith("kvintets/mine/venue"))
    expect(container).toBeEmptyDOMElement()
  })

  it("shows the tip, says it is paid, and posts it to the chat", async () => {
    apiGet.mockResolvedValue(card())
    apiPost.mockResolvedValue(testPlace())
    renderCard()

    expect(await screen.findByText("Café Lajka")).toBeInTheDocument()
    expect(screen.getByText("−15 % on drinks for your kvintet")).toBeInTheDocument()
    expect(screen.getByText(/^first meeting/)).toBeInTheDocument()
    expect(screen.getByText(/Partner venues pay Kvintet/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole("button", { name: "Suggest in chat" }))
    expect(apiPost).toHaveBeenCalledWith("kvintets/mine/places", { json: { venueId: "v1" } })
    await waitFor(() => expect(onSuggested).toHaveBeenCalled())
  })

  it("opens the details with the reason why this venue is shown", async () => {
    apiGet.mockResolvedValue(card())
    renderCard()
    await userEvent.click(await screen.findByRole("button", { name: "Details" }))

    const dialog = screen.getByRole("dialog", { name: "Café Lajka" })
    expect(within(dialog).getByText("Open 8:00–22:00")).toBeInTheDocument()
    expect(within(dialog).getByText(/Why you see this: Café Lajka pays/)).toBeInTheDocument()
    expect(within(dialog).getByRole("button", { name: "Suggest in chat" })).toBeInTheDocument()
  })

  it("sends a member without a location straight to the place question", async () => {
    apiGet.mockResolvedValue(card({ venue: null, missingLocation: "me" }))
    renderCard()

    expect(await screen.findByText(/^Set your location/)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Set my location" })).toHaveAttribute(
      "href",
      "/onboarding?page=place&from=kvintet",
    )
  })

  it("says someone else's location is missing, with nothing to press", async () => {
    apiGet.mockResolvedValue(card({ venue: null, missingLocation: "others" }))
    renderCard()

    expect(await screen.findByText(/^Someone in your kvintet/)).toBeInTheDocument()
    expect(screen.queryByRole("link")).not.toBeInTheDocument()
  })

  it("hides the tip for the group, and says who hid it", async () => {
    apiGet.mockResolvedValue(card())
    apiPut.mockResolvedValue(undefined)
    renderCard()
    const hide = await screen.findByRole("button", { name: "Hide tip" })
    apiGet.mockResolvedValue(card({ venue: null, hidden: { name: "Petr" } }))
    await userEvent.click(hide)

    expect(apiPut).toHaveBeenCalledWith("kvintets/mine/venue/hidden", { json: { hidden: true } })
    expect(await screen.findByText(/^Petr hid the partner tip/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole("button", { name: "Show it again" }))
    expect(apiPut).toHaveBeenLastCalledWith("kvintets/mine/venue/hidden", {
      json: { hidden: false },
    })
  })

  it("points to the vote once the place is in the chat", async () => {
    apiGet.mockResolvedValue(card({ venue: null, place: testPlace() }))
    renderCard()

    expect(await screen.findByText("In chat · 2 of 5 agree")).toBeInTheDocument()
    expect(screen.getByText(/Petr suggested it .* 3 of 5 decide\./)).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Open chat" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Suggest in chat" })).not.toBeInTheDocument()
  })

  it("offers the discount once the group agreed", async () => {
    const place = testPlace({ status: "AGREED", worksCount: 3 })
    apiGet.mockResolvedValue(card({ venue: null, place }))
    renderCard()

    expect(await screen.findByText("You meet at Café Lajka")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Show discount" })).toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: "Details" }))
    expect(screen.getByRole("dialog", { name: "Café Lajka" })).toBeInTheDocument()
  })

  it("steps back when the group prefers another place, until someone asks for the tip", async () => {
    apiGet.mockResolvedValue(card({ place: testPlace({ status: "DECLINED" }) }))
    renderCard()

    expect(await screen.findByText(/agreed to meet somewhere else/)).toBeInTheDocument()
    expect(screen.queryByText("Café Lajka")).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: "Show the partner tip again" }))
    expect(screen.getByRole("button", { name: "Suggest in chat" })).toBeInTheDocument()
  })
})
