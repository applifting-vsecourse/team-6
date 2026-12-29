import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HTTPError } from "ky"
import { toast } from "sonner"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "@/lib/api-client"

import type { FeedKvintet } from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { KvintetFeedPage } from "@/features/kvintet/components/KvintetFeedPage"

const navigate = vi.fn()

// The grey blobatars use the gaze driver, which needs browser APIs jsdom lacks.
vi.mock("@blobatar/react/gaze", () => ({ useGaze: () => ({ ref: vi.fn() }) }))
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }))
vi.mock("@/lib/api-client", () => ({ api: { get: vi.fn(), post: vi.fn() } }))

const reference = {
  cities: [],
  tags: [],
  categories: [
    { slug: "software-development" },
    { slug: "business" },
    { slug: "languages" },
    { slug: "leisure" },
  ],
}

const commonAvailability = {
  weekdays: false,
  weekends: false,
  mornings: false,
  afternoons: false,
  evenings: false,
}

const kvintet = (id: string, title: string, overrides: Partial<FeedKvintet> = {}): FeedKvintet => ({
  id,
  title,
  description: "We swap prompts that save time.",
  categories: ["software-development"],
  cover: "software-development",
  capacity: 5,
  memberCount: 1,
  meetingFrequency: null,
  commonAvailability,
  members: [{ position: "Accountant", teach: ["excel"], learn: [], interests: [] }],
  reasons: [],
  matches: true,
  ...overrides,
})

const apiError = (status: number, code: string) =>
  Object.assign(
    new HTTPError(new Response(null, { status }), new Request("http://api.test"), {} as never),
    {
      data: { code },
    },
  )

// `api.get(path).json()` for the feed and the reference list; `feed` resolves to the items.
const serve = (feed: () => Promise<unknown>, isFallback = false) =>
  vi.mocked(api.get).mockImplementation(
    (path: unknown) =>
      ({
        json: () => {
          if (path === "reference") return Promise.resolve(reference)
          // Asked by the start dialog.
          if (path === "me/billing") return Promise.resolve({ hasAccess: true })
          return feed().then((items) => ({ items, fallback: isFallback }))
        },
      }) as never,
  )

const onCategoryChange = vi.fn()

const renderPage = (filters: { category?: string[] } = {}) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <KvintetFeedPage
        category={filters.category ?? []}
        onCategoryChange={onCategoryChange}
      />
    </QueryClientProvider>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(api.post).mockResolvedValue(new Response(null, { status: 204 }) as never)
})

describe("KvintetFeedPage", () => {
  it("shows a loading state while the feed loads", () => {
    serve(() => new Promise(() => undefined))
    renderPage()

    expect(screen.getByText("Looking for kvintets that suit you…")).toBeInTheDocument()
  })

  it("lists the open kvintets with their count", async () => {
    serve(() => Promise.resolve([kvintet("k1", "From Excel to Python"), kvintet("k2", "Spanish")]))
    renderPage()

    expect(await screen.findByRole("heading", { name: "From Excel to Python" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Spanish" })).toBeInTheDocument()
    expect(screen.getByText("2 kvintets · best match first")).toBeInTheDocument()
    expect(screen.queryByText(/Nothing fits your profile closely/)).not.toBeInTheDocument()
  })

  it("lists a kvintet that fits poorly like any other, with no notice", async () => {
    serve(() =>
      Promise.resolve([
        kvintet("k1", "From Excel to Python"),
        kvintet("k2", "Spanish", { matches: false }),
      ]),
    )
    renderPage()

    expect(await screen.findByRole("heading", { name: "Spanish" })).toBeInTheDocument()
    expect(screen.getByText("2 kvintets · best match first")).toBeInTheDocument()
    expect(screen.queryByText(/Nothing fits your profile closely/)).not.toBeInTheDocument()
  })

  it("says so when nothing fits closely and it lists every open kvintet instead", async () => {
    serve(() => Promise.resolve([kvintet("k1", "From Excel to Python")]), true)
    renderPage()

    expect(
      await screen.findByText(
        "Nothing fits your profile closely yet, so here are all open kvintets, closest first.",
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "From Excel to Python" })).toBeInTheDocument()
  })

  it("shows an empty state that offers to start a kvintet", async () => {
    serve(() => Promise.resolve([]))
    renderPage()

    expect(await screen.findByText("Nothing here yet")).toBeInTheDocument()
    expect(screen.getAllByRole("button", { name: "Start a kvintet" })).toHaveLength(2)
  })

  it("shows an error with a retry that loads the feed again", async () => {
    let attempts = 0
    serve(() => (attempts++ === 0 ? Promise.reject(new Error("boom")) : Promise.resolve([])))
    renderPage()

    expect(await screen.findByText("We couldn't load the kvintets")).toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: "Try again" }))

    expect(await screen.findByText("Nothing here yet")).toBeInTheDocument()
  })

  it("sends someone who is already in a kvintet to Overview", async () => {
    serve(() => Promise.reject(apiError(409, "already_in_kvintet")))
    renderPage()

    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: "/overview", replace: true }))
    expect(toast.info).toHaveBeenCalledWith("You are already in a kvintet.")
    expect(screen.queryByText("We couldn't load the kvintets")).not.toBeInTheDocument()
  })

  it("joins a kvintet, confirms and leaves for Home", async () => {
    serve(() => Promise.resolve([kvintet("k1", "From Excel to Python")]))
    renderPage()

    await userEvent.click(await screen.findByRole("button", { name: /^View / }))
    await userEvent.click(await screen.findByRole("button", { name: "Join this kvintet" }))

    expect(api.post).toHaveBeenCalledWith("kvintets/k1/members")
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: "/overview" }))
    expect(toast.success).toHaveBeenCalledWith("You joined the kvintet.")
  })

  it("explains when the kvintet filled up meanwhile", async () => {
    serve(() => Promise.resolve([kvintet("k1", "From Excel to Python")]))
    vi.mocked(api.post).mockRejectedValue(apiError(409, "kvintet_not_open"))
    renderPage()

    await userEvent.click(await screen.findByRole("button", { name: /^View / }))
    await userEvent.click(await screen.findByRole("button", { name: "Join this kvintet" }))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("This kvintet is full or has already started."),
    )
    expect(navigate).not.toHaveBeenCalled()
  })
})

describe("filters", () => {
  const feed = () =>
    Promise.resolve([
      kvintet("k1", "Spanish", { categories: ["languages"], meetingFrequency: "WEEKLY" }),
      kvintet("k2", "Excel to Python", {
        categories: ["software-development", "business"],
        cover: "software-development",
        meetingFrequency: "BIWEEKLY",
      }),
      kvintet("k3", "Sketching", { categories: ["leisure"], meetingFrequency: null }),
    ])
  const titles = () => screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)

  it("fetches the whole feed once, whatever the filters", async () => {
    serve(feed)
    renderPage({ category: ["languages"] })

    await screen.findByRole("heading", { name: "Spanish" })

    expect(vi.mocked(api.get).mock.calls.filter(([path]) => path === "kvintets/feed")).toEqual([
      ["kvintets/feed"],
    ])
  })

  it("shows everything without filters", async () => {
    serve(feed)
    renderPage()

    await screen.findByRole("heading", { name: "Spanish" })

    expect(titles()).toEqual(["Spanish", "Excel to Python", "Sketching"])
    expect(screen.getByText("3 kvintets · best match first")).toBeInTheDocument()
  })

  it("keeps kvintets with any of the picked categories", async () => {
    serve(feed)
    renderPage({ category: ["business", "leisure"] })

    await screen.findByRole("heading", { name: "Sketching" })

    expect(titles()).toEqual(["Excel to Python", "Sketching"])
    expect(screen.getByText("2 kvintets · best match first")).toBeInTheDocument()
  })

  it("narrows the list with the search, in the title and the description", async () => {
    serve(() =>
      Promise.resolve([
        kvintet("k1", "Spanish", { description: "Coffee and talk." }),
        kvintet("k2", "Excel to Python", { description: "Scripts, one real task." }),
      ]),
    )
    renderPage()
    await screen.findByRole("heading", { name: "Spanish" })

    await userEvent.type(screen.getByRole("searchbox", { name: "Search kvintets" }), "SCRIPTS")
    expect(titles()).toEqual(["Excel to Python"])

    await userEvent.clear(screen.getByRole("searchbox", { name: "Search kvintets" }))
    await userEvent.type(screen.getByRole("searchbox", { name: "Search kvintets" }), "spani")
    expect(titles()).toEqual(["Spanish"])
  })

  it("says so when the search finds nothing, and clears it with the filter", async () => {
    serve(feed)
    renderPage()
    await screen.findByRole("heading", { name: "Spanish" })

    await userEvent.type(screen.getByRole("searchbox", { name: "Search kvintets" }), "zzz")
    expect(await screen.findByText("Nothing for these filters")).toBeInTheDocument()

    await userEvent.click(screen.getByRole("button", { name: "Clear filter" }))
    expect(titles()).toEqual(["Spanish", "Excel to Python", "Sketching"])
  })

  it("ignores a category from the URL that does not exist", async () => {
    serve(feed)
    renderPage({ category: ["bogus"] })

    await screen.findByRole("heading", { name: "Spanish" })

    expect(titles()).toEqual(["Spanish", "Excel to Python", "Sketching"])
  })

  it("reports the picked chip", async () => {
    serve(feed)
    renderPage({ category: ["languages"] })

    const topic = await screen.findByRole("group", { name: "Topic" })
    await userEvent.click(within(topic).getByRole("button", { name: "Business" }))
    expect(onCategoryChange).toHaveBeenLastCalledWith(["languages", "business"])
  })

  it("says so when the filters leave nothing, and clears them", async () => {
    serve(() => Promise.resolve([kvintet("k1", "Spanish", { categories: ["languages"] })]))
    renderPage({ category: ["leisure", "business"] })

    expect(await screen.findByText("Nothing for these filters")).toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: "Clear filter" }))

    expect(onCategoryChange).toHaveBeenCalledWith([])
  })

  it("names the topic when one is picked and nothing is in it", async () => {
    serve(() => Promise.resolve([kvintet("k1", "Spanish", { categories: ["languages"] })]))
    renderPage({ category: ["leisure"] })

    expect(await screen.findByText("Nothing in Leisure")).toBeInTheDocument()
  })

  it("does not call an empty feed a filtered one", async () => {
    serve(() => Promise.resolve([]))
    renderPage({ category: ["languages"] })

    expect(await screen.findByText("Nothing here yet")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Clear filter" })).not.toBeInTheDocument()
  })
})

describe("starting a kvintet", () => {
  const openDialog = async () => {
    serve(() => Promise.resolve([kvintet("k1", "From Excel to Python")]))
    renderPage()
    await userEvent.click(await screen.findByRole("button", { name: "Start a kvintet" }))
    return screen.findByRole("dialog")
  }

  const pickCategory = async (name: string) => {
    await userEvent.click(screen.getByRole("button", { name }))
  }

  it("shows what is missing instead of disabling the button", async () => {
    const dialog = await openDialog()

    await userEvent.click(within(dialog).getByRole("button", { name: "Start a kvintet" }))

    expect(await screen.findByText("Enter a topic")).toBeInTheDocument()
    expect(screen.getByText("Choose a category")).toBeInTheDocument()
    expect(screen.getByText("Describe what the kvintet is about")).toBeInTheDocument()
    expect(api.post).not.toHaveBeenCalled()
  })

  it("creates the kvintet and leaves for Home", async () => {
    const dialog = await openDialog()

    await userEvent.type(
      screen.getByLabelText("What do you want to talk about"),
      "  How to use AI in a small firm ",
    )
    await pickCategory("Business")
    await userEvent.type(screen.getByLabelText("Description"), " We share what works. ")
    await userEvent.click(within(dialog).getByRole("button", { name: "Start a kvintet" }))

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("kvintets", {
        json: {
          title: "How to use AI in a small firm",
          categorySlugs: ["business"],
          description: "We share what works.",
        },
      }),
    )
    await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: "/overview" }))
    expect(toast.success).toHaveBeenCalledWith("Your kvintet is open. Others can join it now.")
  })

  it("shows the server's reason inside the dialog", async () => {
    const dialog = await openDialog()
    vi.mocked(api.post).mockRejectedValue(apiError(409, "already_in_kvintet"))

    await userEvent.type(screen.getByLabelText("What do you want to talk about"), "Topic")
    await pickCategory("Software development")
    await userEvent.type(screen.getByLabelText("Description"), "We talk together.")
    await userEvent.click(within(dialog).getByRole("button", { name: "Start a kvintet" }))

    expect(await screen.findByText("You are already in a kvintet.")).toBeInTheDocument()
  })
})
