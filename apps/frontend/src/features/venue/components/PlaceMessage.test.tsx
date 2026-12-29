import type { ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { stubMatchMedia } from "@/test/matchMedia"

import { testPlace } from "@/features/venue/lib/testVenue"

import { PlaceMessage } from "./PlaceMessage"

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

const renderPlace = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <PlaceMessage placeId={3} />
    </QueryClientProvider>,
  )

describe("PlaceMessage (#293)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    stubMatchMedia(false)
  })

  it("sends the vote and shows the new counts", async () => {
    apiGet.mockResolvedValueOnce(testPlace())
    const voted = testPlace({ worksCount: 2, elsewhereCount: 1, myVote: false })
    apiGet.mockResolvedValue(voted)
    apiPut.mockResolvedValue(voted)
    renderPlace()

    const elsewhere = await screen.findByRole("radio", { name: "Somewhere else · 0" })
    expect(screen.getByText(/a paid suggestion\. 2 of 5 voted\./)).toBeInTheDocument()
    await userEvent.click(elsewhere)

    expect(apiPut).toHaveBeenCalledWith("kvintets/mine/places/3/vote", { json: { works: false } })
    expect(await screen.findByRole("radio", { name: "Somewhere else · 1" })).toBeChecked()
  })

  it.each(["VOTING", "AGREED"] as const)("opens the venue details when %s", async (status) => {
    apiGet.mockResolvedValue(testPlace({ status }))
    renderPlace()
    await userEvent.click(await screen.findByRole("button", { name: "Details" }))

    const dialog = screen.getByRole("dialog", { name: "Café Lajka" })
    expect(within(dialog).getByText("Open 8:00–22:00")).toBeInTheDocument()
    expect(within(dialog).queryByRole("button", { name: "Suggest in chat" })).toBeNull()
  })

  it("opens the discount so that it leads back to the chat", async () => {
    apiGet.mockResolvedValue(testPlace({ status: "AGREED" }))
    renderPlace()

    expect(await screen.findByRole("link", { name: "Show discount" })).toHaveAttribute(
      "href",
      "/kvintet/discount?place=3&from=chat",
    )
  })

  it("takes the vote back on a second press", async () => {
    apiGet.mockResolvedValueOnce(testPlace({ myVote: true }))
    const taken = testPlace({ worksCount: 1 })
    apiGet.mockResolvedValue(taken)
    apiPut.mockResolvedValue(taken)
    renderPlace()
    await userEvent.click(await screen.findByRole("radio", { name: "Works for me · 2" }))

    expect(apiPut).toHaveBeenCalledWith("kvintets/mine/places/3/vote", { json: { works: null } })
    expect(await screen.findByRole("radio", { name: "Works for me · 1" })).not.toBeChecked()
  })

  it("says why a vote failed", async () => {
    apiGet.mockResolvedValue(testPlace())
    apiPut.mockRejectedValue(new Error("boom"))
    renderPlace()
    await userEvent.click(await screen.findByRole("radio", { name: "Works for me · 2" }))

    expect(await screen.findByRole("alert")).toHaveTextContent("An unexpected error occurred.")
  })

  it.each([
    ["AGREED", /^We meet at Café Lajka on/, /Agreed when 3 of 5 said it works/],
    ["DECLINED", /^Where shall we meet on/, /Most of you prefer another place/],
    ["PARTNER_ENDED", /^Where shall we meet on/, /so there is no discount/],
    ["REPLACED", /^Where shall we meet on/, /newer place suggestion replaced/],
  ] as const)("closes the vote when %s", async (status, title, text) => {
    apiGet.mockResolvedValue(testPlace({ status, canVote: false }))
    renderPlace()

    expect(await screen.findByText(title)).toBeInTheDocument()
    expect(screen.getByText(text)).toBeInTheDocument()
    expect(screen.queryByRole("radio")).not.toBeInTheDocument()
    expect(screen.queryAllByRole("button", { name: "Details" })).toHaveLength(
      status === "AGREED" ? 1 : 0,
    )
    await waitFor(() =>
      expect(screen.queryAllByRole("link", { name: "Show discount" })).toHaveLength(
        status === "AGREED" ? 1 : 0,
      ),
    )
  })
})
