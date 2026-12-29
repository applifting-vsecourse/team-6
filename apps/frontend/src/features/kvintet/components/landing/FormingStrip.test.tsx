import type { ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { FormingPreviewItem } from "@/features/kvintet/api/formingPreviewQueryOptions"
import { FormingStrip } from "@/features/kvintet/components/landing/FormingStrip"

const api = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock("@/lib/api-client", () => ({ api }))
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => vi.fn(),
  Link: ({ children, to, className }: { children?: ReactNode; to: string; className?: string }) => (
    <a
      href={to}
      className={className}
    >
      {children}
    </a>
  ),
}))

const kvintet = (id: string, overrides: Partial<FormingPreviewItem> = {}): FormingPreviewItem => ({
  id,
  title: `Kvintet ${id}`,
  categories: ["software-development", "business", "data-ai"],
  cover: "software-development",
  capacity: 5,
  memberCount: 2,
  members: [{ position: "Backend developer" }, { position: null }],
  ...overrides,
})

// What the signed-in feed carries on top of the public preview, for the details view.
const feedDetails = {
  description: "We swap prompts that save time.",
  meetingFrequency: "WEEKLY",
  commonAvailability: {
    weekdays: true,
    weekends: false,
    mornings: false,
    afternoons: false,
    evenings: true,
  },
}

const renderStrip = (items: FormingPreviewItem[] | Error, canJoin = false) => {
  api.get.mockReturnValue({
    json: () => (items instanceof Error ? Promise.reject(items) : Promise.resolve({ items })),
  })
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <FormingStrip canJoin={canJoin} />
    </QueryClientProvider>,
  )
}

describe("FormingStrip", () => {
  beforeEach(() => api.get.mockReset())

  it("asks the public preview endpoint and lists each kvintet with its seats and roles", async () => {
    renderStrip([kvintet("a"), kvintet("b")])

    expect(
      await screen.findByRole("heading", { level: 2, name: "Kvintets that are forming right now" }),
    ).toBeVisible()
    expect(api.get).toHaveBeenCalledWith("kvintets/forming-preview")
    expect(screen.getByRole("heading", { level: 3, name: "Kvintet a" })).toBeInTheDocument()
    expect(screen.getAllByText("2 / 5")).toHaveLength(2)
    // A role missing from the profile shows the generic label, and the free seats are counted.
    expect(screen.getAllByText(/Backend developer · Member/)).toHaveLength(2)
    expect(screen.getAllByText(/3 free seats/)).toHaveLength(2)
  })

  it("offers sign-up as the only action", async () => {
    renderStrip([kvintet("a")])

    const join = await screen.findByRole("link", { name: "Sign up to join" })

    expect(join).toHaveAttribute("href", "/signup")
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  // The preview and the feed are different requests with different answers.
  const renderSignedIn = (feed: object | Error) => {
    api.get.mockImplementation((url: string) => ({
      json: () => {
        if (url !== "kvintets/feed") return Promise.resolve({ items: [kvintet("public")] })
        return feed instanceof Error ? Promise.reject(feed) : Promise.resolve(feed)
      },
    }))
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <FormingStrip canJoin />
      </QueryClientProvider>,
    )
  }

  it("shows someone without a kvintet the top three of their feed, each with its details", async () => {
    const user = userEvent.setup()
    const items = ["a", "b", "c", "d"].map((id) => ({
      ...kvintet(id),
      ...feedDetails,
      members: [{ position: "Backend developer", teach: [], learn: [], interests: [] }],
      reasons: [],
      matches: true,
    }))
    renderSignedIn({ items, fallback: false })

    await user.click(await screen.findByRole("button", { name: "View Kvintet a" }))

    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Join this kvintet" })).toBeEnabled()
    expect(screen.queryByText("Kvintet d")).not.toBeInTheDocument()
    expect(screen.queryByText("Kvintet public")).not.toBeInTheDocument()
  })

  const feedItem = (id: string, isMatch: boolean) => ({
    ...kvintet(id),
    ...feedDetails,
    members: [{ position: "Backend developer", teach: [], learn: [], interests: [] }],
    reasons: [],
    matches: isMatch,
  })

  it("skips the ones that fit them poorly", async () => {
    renderSignedIn({ items: [feedItem("a", true), feedItem("b", false)], fallback: false })

    expect(await screen.findByRole("button", { name: "View Kvintet a" })).toBeInTheDocument()
    expect(screen.queryByText("Kvintet b")).not.toBeInTheDocument()
  })

  it("picks from all of them when none fits closely", async () => {
    renderSignedIn({ items: [feedItem("a", false)], fallback: true })

    expect(await screen.findByRole("button", { name: "View Kvintet a" })).toBeInTheDocument()
  })

  it("sends them Home when the feed is refused, such as with an unfinished profile", async () => {
    renderSignedIn(new Error("403"))

    expect(await screen.findByRole("link", { name: "Go to Home" })).toHaveAttribute(
      "href",
      "/overview",
    )
    expect(screen.queryByRole("link", { name: "Sign up to join" })).not.toBeInTheDocument()
  })

  it("gives a visitor no details view", async () => {
    renderStrip([kvintet("a")])

    await screen.findByRole("link", { name: "Sign up to join" })

    expect(screen.queryByRole("button")).not.toBeInTheDocument()
    expect(api.get).not.toHaveBeenCalledWith("kvintets/feed")
  })

  it("keeps the third card off a phone", async () => {
    renderStrip([kvintet("a"), kvintet("b"), kvintet("c")])

    const cards = await screen.findAllByRole("listitem")
    const kvintets = cards.filter((item) => item.querySelector("h3"))

    expect(kvintets).toHaveLength(3)
    expect(kvintets[1]).not.toHaveClass("max-md:hidden")
    expect(kvintets[2]).toHaveClass("max-md:hidden")
  })

  it("shows nothing, not even the heading, when there is nothing forming", async () => {
    renderStrip([])

    await vi.waitFor(() => expect(api.get).toHaveBeenCalled())

    expect(screen.queryByRole("heading")).not.toBeInTheDocument()
  })

  it("shows nothing when the request fails", async () => {
    renderStrip(new Error("down"))

    await vi.waitFor(() => expect(api.get).toHaveBeenCalled())

    expect(screen.queryByRole("heading")).not.toBeInTheDocument()
  })
})
