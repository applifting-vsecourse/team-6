import type { ReactNode } from "react"
import { render, screen, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { makeKvintetDetails, makeMember } from "@/test/fixtures"

import { ActiveHome } from "@/features/kvintet/components/home/ActiveHome"

vi.mock("@blobatar/react/gaze", () => ({ useGaze: () => ({ ref: vi.fn() }) }))
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children?: ReactNode; to: string }) => <a href={to}>{children}</a>,
}))

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    width: 480,
    height: 288,
  } as DOMRect)
})

const active = makeKvintetDetails({
  status: "ACTIVE",
  activatedAt: "2026-10-22T12:00:00Z",
  openSeatsCount: 0,
  members: [
    makeMember({ userId: "u1", isCurrentUser: true }),
    makeMember({ userId: "u2", name: "Eva", username: "eva" }),
    makeMember({ userId: "u3", name: "Petr", username: "petr" }),
    makeMember({ userId: "u4", name: "Karel", username: "karel" }),
    makeMember({ userId: "u5", name: "Lucie", username: "lucie" }),
  ],
  voteStatus: {
    isOpen: false,
    minMembers: 3,
    canVote: false,
    userHasVoted: true,
    votedCount: 5,
    totalCount: 5,
  },
  commonPreferences: {
    city: null,
    meetingFrequency: "BIWEEKLY",
    weekdays: true,
    weekends: false,
    mornings: false,
    afternoons: true,
    evenings: true,
  },
})

const evaSaid = {
  authorId: "u2",
  authorName: "Eva",
  authorUsername: null,
  body: "Thursday evening works for me. How about Café Lajka?",
  createdAt: "2026-11-30T10:00:00Z",
}

const renderHome = (props: Partial<React.ComponentProps<typeof ActiveHome>> = {}) =>
  render(
    <ActiveHome
      kvintet={active}
      firstName="Jana"
      ownSeed="jana"
      currentUserId="u1"
      lastMessage={evaSaid}
      unreadCount={2}
      {...props}
    />,
  )

describe("ActiveHome", () => {
  it("greets, says the kvintet is waiting and has a single h1", () => {
    renderHome()

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1)
    expect(screen.getByText("Your kvintet is waiting for you.")).toBeInTheDocument()
  })

  it("quotes the last message and the unread count in the hero, with a way to the chat", () => {
    renderHome()

    const hero = screen.getByRole("region", { name: "AI at work – what really works" })
    expect(within(hero).getByText("YOUR KVINTET · ACTIVE")).toBeInTheDocument()
    expect(
      within(hero).getByText(/Eva: “Thursday evening works for me\. How about Café Lajka\?”/),
    ).toBeInTheDocument()
    expect(within(hero).getByText(/You have 2 new messages\./)).toBeInTheDocument()
    expect(within(hero).getByRole("link", { name: "Open your kvintet" })).toHaveAttribute(
      "href",
      "/kvintet",
    )
    expect(within(hero).getByRole("link", { name: "Open chat (2 new)" })).toHaveAttribute(
      "href",
      "/kvintet/messages",
    )
  })

  it("writes plain 'Open chat' and no sentence when nothing is unread", () => {
    renderHome({ unreadCount: 0 })

    expect(screen.getByRole("link", { name: "Open chat" })).toBeInTheDocument()
    expect(screen.queryByText(/new message/)).not.toBeInTheDocument()
  })

  it("invites to plan a meeting when nobody has written yet", () => {
    renderHome({ lastMessage: undefined, unreadCount: 0 })

    expect(screen.getAllByText("Plan your next meeting together.").length).toBeGreaterThan(0)
    expect(screen.getByText("No messages yet. Say hello!")).toBeInTheDocument()
  })

  it("calls your own last message 'You', not your name", () => {
    renderHome({ lastMessage: { ...evaSaid, authorId: "u1", authorName: "Jana" } })

    const block = screen
      .getByRole("heading", { level: 3, name: "Last message" })
      .closest("section")!
    expect(within(block).getByText("You")).toBeInTheDocument()
  })

  it("shows when everyone can meet, and leaves the block out when that is unknown", () => {
    const { unmount } = renderHome()
    const block = screen.getByRole("heading", { level: 3, name: "Common time" }).closest("section")!
    expect(within(block).getByRole("table")).toBeInTheDocument()
    unmount()

    renderHome({ kvintet: { ...active, commonPreferences: null } })
    expect(screen.queryByRole("heading", { name: "Common time" })).not.toBeInTheDocument()
  })

  it("counts the members and says since when", () => {
    renderHome()

    expect(screen.getByRole("heading", { level: 3, name: "Members" })).toBeInTheDocument()
    expect(screen.getByText(/^5 people since /)).toBeInTheDocument()
  })

  it("shows a confirmed date without an author", () => {
    renderHome({
      lastMessage: {
        ...evaSaid,
        authorId: null,
        authorName: null,
        body: "The group picked Wed 9 Dec.",
        isSystem: true,
      },
    })

    const hero = screen.getByRole("region", { name: "AI at work – what really works" })
    expect(within(hero).getByText(/^The group picked Wed 9 Dec\./)).toBeInTheDocument()
    expect(screen.queryByText(/Former member|Deleted/i)).not.toBeInTheDocument()
  })
})
