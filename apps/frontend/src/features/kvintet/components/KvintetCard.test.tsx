import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import type { FeedKvintet } from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { KvintetCard } from "@/features/kvintet/components/KvintetCard"

const commonAvailability = {
  weekdays: false,
  weekends: false,
  mornings: false,
  afternoons: false,
  evenings: false,
}

const kvintet: FeedKvintet = {
  id: "k1",
  title: "Using AI at work",
  description: "We swap prompts that save time.",
  categories: ["software-development", "business"],
  cover: "software-development",
  capacity: 5,
  memberCount: 2,
  meetingFrequency: "BIWEEKLY",
  commonAvailability,
  members: [
    {
      position: "Backend developer",
      teach: ["python", "sql"],
      learn: ["ux-design"],
      interests: ["startups"],
    },
    { position: null, teach: [], learn: [], interests: [] },
  ],
  reasons: [
    { code: "learn", tag: "python" },
    { code: "topic", category: "data-ai" },
    { code: "frequency" },
  ],
  matches: true,
}

const renderCard = (overrides: Partial<FeedKvintet> = {}, onJoin = vi.fn()) => {
  render(
    <KvintetCard
      kvintet={{ ...kvintet, ...overrides }}
      isJoining={false}
      isDisabled={false}
      onJoin={onJoin}
    />,
  )
  return onJoin
}

describe("KvintetCard", () => {
  it("shows the cover named by the kvintet's `cover` field", () => {
    renderCard({ cover: "business" })

    expect(document.querySelector("[data-cover]")).toHaveAttribute("data-cover", "business")
  })

  it("has a Details button instead of Join; joining happens in the details view", () => {
    renderCard()

    expect(screen.getByRole("button", { name: /^View / })).toHaveTextContent("Details")
    expect(screen.queryByRole("button", { name: "Join" })).not.toBeInTheDocument()
  })

  it("opens the details view from the button and from a click on the card", async () => {
    renderCard()

    await userEvent.click(screen.getByRole("button", { name: /^View / }))
    expect(await screen.findByRole("dialog", { name: "Using AI at work" })).toBeInTheDocument()
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument())

    await userEvent.click(screen.getByText("We swap prompts that save time."))
    expect(await screen.findByRole("dialog", { name: "Using AI at work" })).toBeInTheDocument()
  })

  it("shows the topic, every category and how many seats are taken", () => {
    renderCard()

    expect(screen.getByRole("heading", { name: "Using AI at work" })).toBeInTheDocument()
    expect(screen.getByText("Software development")).toBeInTheDocument()
    expect(screen.getByText("Business")).toBeInTheDocument()
    expect(screen.getByText("2 / 5")).toBeInTheDocument()
  })

  it("clamps the title to two lines and the description to three, with no Show more", () => {
    renderCard()

    expect(screen.getByRole("heading", { name: "Using AI at work" })).toHaveClass("line-clamp-2")
    expect(screen.getByText("We swap prompts that save time.")).toHaveClass("line-clamp-3")
    expect(screen.queryByText("Show more")).not.toBeInTheDocument()
  })

  it("shows at most two topic chips and the rest as +N", () => {
    renderCard({
      categories: ["software-development", "business", "languages", "leisure"],
      reasons: [],
    })

    expect(screen.getByText("Software development")).toBeInTheDocument()
    expect(screen.getByText("Business")).toBeInTheDocument()
    expect(screen.queryByText("Languages")).not.toBeInTheDocument()
    expect(screen.getByText("+2")).toBeInTheDocument()
  })

  it("says why the kvintet suits the user in one chip, the others as +N", () => {
    renderCard()

    expect(screen.getByText("Someone here teaches Python")).toBeInTheDocument()
    expect(screen.queryByText("Your topic: Data & AI")).not.toBeInTheDocument()
    expect(screen.getByText("+2")).toBeInTheDocument()
  })

  it("shows no reasons when there are none", () => {
    renderCard({ reasons: [] })

    expect(screen.queryByText("Why it suits you:")).not.toBeInTheDocument()
  })

  it("names each member by role on one line, with the free seats kept at the end", () => {
    renderCard()

    // A member without a role yet still counts, as "Member", never by name.
    expect(screen.getByText("Who is in")).toBeInTheDocument()
    expect(screen.getByText("Backend developer · Member")).toHaveClass("truncate")
    expect(screen.getByText("· 3 free seats")).toHaveClass("shrink-0", "text-muted-foreground")
  })

  it("does not mention free seats when the kvintet is full", () => {
    renderCard({
      capacity: 2,
      members: [
        { position: "Designer", teach: [], learn: [], interests: [] },
        { position: "Analyst", teach: [], learn: [], interests: [] },
      ],
    })

    expect(screen.getByText("Designer · Analyst")).toBeInTheDocument()
    expect(screen.queryByText(/free seat/)).not.toBeInTheDocument()
  })

  it("shows what the members share, only when there is something", () => {
    const { unmount } = render(
      <KvintetCard
        kvintet={kvintet}
        isJoining={false}
        isDisabled={false}
        onJoin={vi.fn()}
      />,
    )
    expect(screen.getByText("every two weeks")).toBeInTheDocument()
    unmount()

    renderCard({ meetingFrequency: null })
    expect(screen.queryByText("every two weeks")).not.toBeInTheDocument()
  })

  it("joins from the details view with the kvintet id", async () => {
    const onJoin = renderCard()

    await userEvent.click(screen.getByRole("button", { name: /^View / }))
    await userEvent.click(await screen.findByRole("button", { name: "Join this kvintet" }))

    expect(onJoin).toHaveBeenCalledWith("k1")
  })

  it("closes the details view with Close, without reopening it", async () => {
    renderCard()

    await userEvent.click(screen.getByRole("button", { name: /^View / }))
    await userEvent.click(await screen.findByRole("button", { name: "Close" }))

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument())
  })

  it("ignores a click on the overlay, which bubbles to the card through the portal", async () => {
    renderCard()
    await userEvent.click(screen.getByRole("button", { name: /^View / }))
    await screen.findByRole("dialog")

    fireEvent.click(document.querySelector("[data-slot=dialog-overlay]")!)

    expect(screen.getByRole("dialog")).toBeInTheDocument()
  })

  it("disables joining in the details view while another join is in flight", async () => {
    render(
      <KvintetCard
        kvintet={kvintet}
        isJoining={false}
        isDisabled
        onJoin={vi.fn()}
      />,
    )

    await userEvent.click(screen.getByRole("button", { name: /^View / }))

    expect(await screen.findByRole("button", { name: "Join this kvintet" })).toBeDisabled()
  })

  it("keeps long strings from widening or lengthening the card", () => {
    const long = "Supercalifragilisticexpialidocious".repeat(4)
    renderCard({
      title: long,
      description: long.repeat(2),
      members: [{ position: long, teach: [], learn: [], interests: [] }],
    })

    const title = screen.getByRole("heading", { name: long })
    expect(title.closest("[aria-labelledby]")).toHaveClass("min-w-0", "h-full")
    expect(title).toHaveClass("wrap-anywhere", "line-clamp-2")
    expect(screen.getByText(long.repeat(2))).toHaveClass("wrap-anywhere", "line-clamp-3")
    expect(screen.getByText(long, { selector: "span" })).toHaveClass("truncate")
  })
})
