import type { ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HTTPError } from "ky"
import { toast } from "sonner"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "@/lib/api-client"
import { makeFeedKvintet } from "@/test/fixtures"
import { stubMatchMedia } from "@/test/matchMedia"

import type { FeedKvintet } from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { kvintetKeys } from "@/features/kvintet/api/kvintetKeys"
import { NoKvintetHome } from "@/features/kvintet/components/home/NoKvintetHome"

vi.mock("@blobatar/react/gaze", () => ({ useGaze: () => ({ ref: vi.fn() }) }))
vi.mock("@/lib/api-client", () => ({ api: { get: vi.fn(), post: vi.fn() } }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }))
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => vi.fn(),
  Link: ({ children, to }: { children?: ReactNode; to: string }) => <a href={to}>{children}</a>,
}))

const respond = (data: unknown) => ({ json: () => Promise.resolve(data), status: 200 }) as never
const apiError = (status: number, code: string) =>
  Object.assign(
    new HTTPError(new Response(null, { status }), new Request("http://api.test"), {} as never),
    { data: { code } },
  )

let feed: { items: FeedKvintet[]; fallback: boolean }

const renderHome = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const view = render(
    <QueryClientProvider client={queryClient}>
      <NoKvintetHome
        firstName="Jana"
        ownSeed="jana"
      />
    </QueryClientProvider>,
  )
  return { ...view, queryClient }
}

const three = [
  makeFeedKvintet({ id: "f1", title: "AI at work" }),
  makeFeedKvintet({ id: "f2", title: "From Excel to Python", memberCount: 2 }),
  makeFeedKvintet({ id: "f3", title: "Public speaking without stress", memberCount: 4 }),
]

beforeEach(() => {
  vi.clearAllMocks()
  stubMatchMedia(true)
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    width: 480,
    height: 288,
  } as DOMRect)
  feed = { items: three, fallback: false }
  vi.mocked(api.get).mockImplementation((path: unknown) =>
    String(path).includes("kvintets/feed") ? respond(feed) : respond({}),
  )
  vi.mocked(api.post).mockImplementation(() => respond({}))
})

afterEach(() => vi.unstubAllGlobals())

describe("NoKvintetHome on a desktop", () => {
  it("greets and says which kvintet suits you best", async () => {
    renderHome()

    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("Hi, Jana")
    expect(screen.getByText("This Kvintet suits you the best.")).toBeInTheDocument()
  })

  it("shows a placeholder while the feed loads", () => {
    renderHome()

    expect(screen.getByRole("status")).toBeInTheDocument()
  })

  it("makes the best match the hero, with why it fits and who is in", async () => {
    renderHome()

    const hero = await screen.findByRole("region", { name: "AI at work" })
    expect(within(hero).getByText("BEST MATCH FOR YOU")).toBeInTheDocument()
    expect(within(hero).getByText("Same time options")).toBeInTheDocument()
    expect(within(hero).getByText("Who is in")).toBeInTheDocument()
    expect(within(hero).getByText(/2 free seats/)).toBeInTheDocument()
  })

  it("has no Join button on Home: Details opens the view where joining happens", async () => {
    renderHome()
    const hero = await screen.findByRole("region", { name: "AI at work" })

    expect(screen.queryByRole("button", { name: /^Join/ })).not.toBeInTheDocument()
    await userEvent.click(within(hero).getByRole("button", { name: "View AI at work" }))
    await userEvent.click(await screen.findByRole("button", { name: "Join this kvintet" }))

    await waitFor(() => expect(api.post).toHaveBeenCalledWith("kvintets/f1/members"))
  })

  it("tells the person when joining failed and reloads the feed", async () => {
    vi.mocked(api.post).mockImplementationOnce(() => {
      throw apiError(409, "kvintet_not_open")
    })
    const { queryClient } = renderHome()
    const invalidate = vi.spyOn(queryClient, "invalidateQueries")
    const hero = await screen.findByRole("region", { name: "AI at work" })

    await userEvent.click(within(hero).getByRole("button", { name: "View AI at work" }))
    await userEvent.click(await screen.findByRole("button", { name: "Join this kvintet" }))

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalled()
      expect(invalidate).toHaveBeenCalledWith(
        expect.objectContaining({ queryKey: kvintetKeys.feed() }),
      )
    })
  })

  it("lists the 2nd and 3rd best under 'These suit you too', each with Details", async () => {
    renderHome()

    const section = (await screen.findByRole("heading", { name: "These suit you too" })).closest(
      "section",
    )!
    expect(within(section).getByText("Your 2nd and 3rd best matches")).toBeInTheDocument()
    expect(
      within(section)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(["From Excel to Python", "Public speaking without stress"])
    expect(within(section).getAllByRole("button", { name: /^View / })).toHaveLength(2)
  })

  it("leaves 'These suit you too' out when there is only one kvintet", async () => {
    feed = { items: three.slice(0, 1), fallback: false }
    renderHome()

    await screen.findByRole("region", { name: "AI at work" })
    expect(screen.queryByRole("heading", { name: "These suit you too" })).not.toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Open the kvintet feed" })).toBeInTheDocument()
  })

  it("with no kvintet at all still offers to start one or browse the feed", async () => {
    feed = { items: [], fallback: false }
    renderHome()

    expect(await screen.findByText("No kvintets to join right now.")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Start your own" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Open the kvintet feed" })).toHaveAttribute(
      "href",
      "/kvintet/feed",
    )
  })

  it("opens the start dialog from the footer", async () => {
    renderHome()

    await userEvent.click(await screen.findByRole("button", { name: "Start your own" }))

    expect(await screen.findByRole("heading", { name: /Start a kvintet/i })).toBeInTheDocument()
  })

  it("explains that Home shows the top three only", async () => {
    renderHome()

    expect(await screen.findByText("But that's not all")).toBeInTheDocument()
    expect(
      screen.getByText("Want to see more? Browse every kvintet in the kvintet feed."),
    ).toBeInTheDocument()
  })

  it("does not suggest a kvintet that fits poorly", async () => {
    const poorFit = makeFeedKvintet({ id: "f2", title: "From Excel to Python", matches: false })
    feed = { items: [...three.slice(0, 1), poorFit], fallback: false }
    renderHome()

    await screen.findByRole("region", { name: "AI at work" })
    expect(screen.queryByText("From Excel to Python")).not.toBeInTheDocument()
  })

  it("picks from every open kvintet when none fits closely", async () => {
    feed = { items: three.map((item) => ({ ...item, matches: false })), fallback: true }
    renderHome()

    await screen.findByRole("region", { name: "AI at work" })
    expect(screen.getByRole("heading", { name: "From Excel to Python" })).toBeInTheDocument()
  })

  it("shows an alert with a retry that asks for the feed again", async () => {
    vi.mocked(api.get).mockImplementation((path: unknown) => {
      if (String(path).includes("kvintets/feed")) throw apiError(500, "internal")
      return respond({})
    })
    renderHome()

    expect(await screen.findByRole("alert")).toBeInTheDocument()
    const calls = vi.mocked(api.get).mock.calls.length
    await userEvent.click(screen.getByRole("button", { name: "Try again" }))

    await waitFor(() => expect(vi.mocked(api.get).mock.calls.length).toBeGreaterThan(calls))
  })
})

describe("NoKvintetHome on a phone", () => {
  beforeEach(() => stubMatchMedia(false))

  it("swaps the hero and the cards for the swipe deck", async () => {
    renderHome()

    expect(await screen.findByText("1 OF 3")).toBeInTheDocument()
    expect(screen.getByText("Swipe through the kvintets that fit you.")).toBeInTheDocument()
    expect(screen.queryByRole("heading", { name: "These suit you too" })).not.toBeInTheDocument()
    expect(screen.queryByText("BEST MATCH FOR YOU")).not.toBeInTheDocument()
  })

  it("keeps a kvintet that fits poorly out of the deck", async () => {
    feed = { items: [...three, makeFeedKvintet({ id: "f4", matches: false })], fallback: false }
    renderHome()

    expect(await screen.findByText("1 OF 3")).toBeInTheDocument()
  })

  it("swipes through every open kvintet when none fits closely", async () => {
    feed = { items: three.map((item) => ({ ...item, matches: false })), fallback: true }
    renderHome()

    expect(await screen.findByText("1 OF 3")).toBeInTheDocument()
  })

  it("starts your own kvintet from under the deck", async () => {
    renderHome()
    await screen.findByText("1 OF 3")

    await userEvent.click(screen.getByRole("button", { name: "Start your own" }))

    expect(await screen.findByRole("heading", { name: /Start a kvintet/i })).toBeInTheDocument()
  })

  it("with no kvintet shows the empty text and the same ways forward as on a desktop", async () => {
    feed = { items: [], fallback: false }
    renderHome()

    expect(await screen.findByText("No kvintets to join right now.")).toBeInTheDocument()
    expect(screen.queryByRole("group", { name: "Kvintets that fit you" })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Start your own" })).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Open the kvintet feed" })).toBeInTheDocument()
  })
})

describe("the notice after leaving a kvintet", () => {
  it("shows it once, and forgets it when Home is left", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    queryClient.setQueryData(kvintetKeys.left(), "Public speaking")
    const view = render(
      <QueryClientProvider client={queryClient}>
        <NoKvintetHome ownSeed="jana" />
      </QueryClientProvider>,
    )

    expect(await screen.findByText("You left “Public speaking”")).toBeInTheDocument()
    view.unmount()

    expect(queryClient.getQueryData(kvintetKeys.left())).toBeNull()
  })
})
