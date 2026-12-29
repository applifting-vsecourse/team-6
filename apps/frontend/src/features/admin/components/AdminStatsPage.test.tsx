import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "@/lib/api-client"

import { AdminStatsPage } from "./AdminStatsPage"

vi.mock("@/lib/api-client", () => ({ api: { get: vi.fn() } }))
// Its own query and tests (TrialInvites.test.tsx).
vi.mock("./TrialInvites", () => ({ TrialInvites: () => null }))

const kvintet = (id: string, status: "FORMING" | "ACTIVE", members: number, title: string) => ({
  id,
  title,
  category: "technology",
  status,
  members,
  votingOpen: status === "FORMING" && members >= 3,
  createdAt: new Date(Date.now() - 3 * 86_400_000).toISOString(),
})

const stats = {
  users: {
    registered: 48,
    registeredThisWeek: 6,
    onboarded: 24,
    activeToday: 12,
    inKvintet: 29,
    inActiveKvintet: 22,
  },
  subscriptions: {
    paying: 38,
    payingThisWeek: 5,
    freeMonth: 21,
    freeMonthThisWeek: 9,
    students: 64,
    paymentFailed: 2,
  },
  kvintetsTotal: 3,
  kvintets: [
    kvintet("a", "ACTIVE", 5, "AI at work"),
    kvintet("b", "FORMING", 3, "Public speaking"),
    kvintet("c", "FORMING", 1, "Spanish"),
  ],
}

const respondWith = (json: () => Promise<unknown>) =>
  vi.mocked(api.get).mockReturnValue({ json } as never)

const renderPage = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <AdminStatsPage />
    </QueryClientProvider>,
  )

describe("AdminStatsPage", () => {
  beforeEach(() => vi.clearAllMocks())

  it("shows the tiles and the funnel from the stats", async () => {
    respondWith(() => Promise.resolve(stats))
    renderPage()

    expect(await screen.findByText("+6 this week")).toBeInTheDocument()
    expect(api.get).toHaveBeenCalledWith("admin/stats")
    expect(screen.getByText("50% of registered")).toBeInTheDocument()
    expect(screen.getByText("22 in one that has started")).toBeInTheDocument()
    const funnel = screen.getByRole("heading", { name: "From sign-up to an active kvintet" })
    expect(
      within(funnel.parentElement!)
        .getAllByRole("listitem")
        .map((r) => r.textContent),
    ).toEqual(["Registered48", "Finished onboarding24", "In a kvintet29", "In an active kvintet22"])
  })

  it("shows the subscription tiles between the tiles and the funnel", async () => {
    respondWith(() => Promise.resolve(stats))
    renderPage()

    expect(await screen.findByText("+5 this week")).toBeInTheDocument()
    const section = screen.getByRole("region", { name: "Subscriptions" })
    expect(
      [...section.querySelectorAll("[data-slot=card]")].map((tile) => tile.textContent),
    ).toEqual([
      "Paying38+5 this week",
      "On a free month219 from links this week",
      "Students (free)64confirmed e-mail",
      "Payment failed2waiting for a new card",
    ])
  })

  it("has a top-level heading for assistive technology", async () => {
    respondWith(() => Promise.resolve(stats))
    renderPage()

    expect(await screen.findByRole("heading", { level: 1, name: "Admin" })).toBeInTheDocument()
  })

  it("shrinks a 4–5 digit tile number on a phone so it fits a half-width tile", async () => {
    const users = { ...stats.users, registered: 1234, onboarded: 999 }
    respondWith(() => Promise.resolve({ ...stats, users }))
    renderPage()

    expect(await screen.findByText("1,234", { selector: "p" })).toHaveClass("text-h1-mobile")
    expect(screen.getByText("999", { selector: "p" })).toHaveClass("text-display-mobile")
  })

  it("lists every kvintet with its seats and age and filters it by the chips", async () => {
    respondWith(() => Promise.resolve(stats))
    renderPage()

    expect(await screen.findByText("AI at work")).toBeInTheDocument()
    expect(screen.getAllByText("3 days")).toHaveLength(3)
    expect(screen.getByRole("img", { name: "3 of 5 seats taken" })).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: "All 3" })).toBeChecked()

    await userEvent.click(screen.getByRole("radio", { name: "Can vote 1" }))
    expect(screen.queryByText("AI at work")).not.toBeInTheDocument()
    expect(screen.getByText("Public speaking")).toBeInTheDocument()

    await userEvent.click(screen.getByRole("radio", { name: "Waiting 1" }))
    expect(screen.getByText("Spanish")).toBeInTheDocument()
    expect(screen.queryByText("Public speaking")).not.toBeInTheDocument()
  })

  it("links the matching data downloads", async () => {
    respondWith(() => Promise.resolve(stats))
    renderPage()

    const link = await screen.findByRole("link", { name: "Feed loads" })
    expect(link).toHaveAttribute("href", expect.stringMatching(/\/admin\/export\/feed$/))
    expect(screen.getAllByRole("link")).toHaveLength(4)
  })

  it("copes with zero registrations and no kvintets", async () => {
    respondWith(() =>
      Promise.resolve({
        users: {
          registered: 0,
          registeredThisWeek: 0,
          onboarded: 0,
          activeToday: 0,
          inKvintet: 0,
          inActiveKvintet: 0,
        },
        subscriptions: {
          paying: 0,
          payingThisWeek: 0,
          freeMonth: 0,
          freeMonthThisWeek: 0,
          students: 0,
          paymentFailed: 0,
        },
        kvintetsTotal: 0,
        kvintets: [],
      }),
    )
    renderPage()

    expect(await screen.findByText("0% of registered")).toBeInTheDocument()
    expect(screen.getByText("No kvintets here.")).toBeInTheDocument()
  })

  it("pages the list by 20 and goes back to page 1 when the filter changes", async () => {
    const many = Array.from({ length: 45 }, (_, i) => kvintet(`k${i}`, "ACTIVE", 5, `Group ${i}`))
    respondWith(() => Promise.resolve({ ...stats, kvintetsTotal: 45, kvintets: many }))
    renderPage()

    expect(await screen.findByText("Page 1 of 3")).toBeInTheDocument()
    expect(screen.getByText("Group 19")).toBeInTheDocument()
    expect(screen.queryByText("Group 20")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled()

    await userEvent.click(screen.getByRole("button", { name: "Next" }))
    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument()
    expect(screen.getByText("Group 20")).toBeInTheDocument()

    await userEvent.click(screen.getByRole("radio", { name: /Waiting/ }))
    expect(screen.queryByText(/Page \d of/)).not.toBeInTheDocument()
  })

  it("tells the admin when the list is cut short", async () => {
    respondWith(() => Promise.resolve({ ...stats, kvintetsTotal: 250 }))
    renderPage()

    expect(await screen.findByText(/Showing the newest 3 of 250 kvintets/)).toBeInTheDocument()
  })

  it("says the numbers failed to load and retries on request", async () => {
    // Only the numbers fail; the other sections have an error state of their own.
    vi.mocked(api.get).mockImplementation(
      (path) =>
        ({
          json: () =>
            path === "admin/stats" ? Promise.reject(new Error("boom")) : Promise.resolve([]),
        }) as never,
    )
    renderPage()

    expect(await screen.findByRole("alert")).toHaveTextContent("The numbers could not be loaded")

    respondWith(() => Promise.resolve(stats))
    await userEvent.click(screen.getByRole("button", { name: "Try again" }))

    expect(await screen.findByText("+6 this week")).toBeInTheDocument()
  })
})
