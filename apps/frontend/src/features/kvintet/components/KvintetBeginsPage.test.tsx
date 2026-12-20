import type { ReactNode } from "react"
import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { KvintetDetails, KvintetMember } from "@/features/kvintet/api/kvintetApi"
import type { useMyKvintet } from "@/features/kvintet/hooks/useMyKvintet"

import { KvintetBeginsPage } from "./KvintetBeginsPage"

const mockUseMyKvintet = vi.fn<() => ReturnType<typeof useMyKvintet>>()
const mockMarkSeen = vi.fn()

vi.mock("@/features/kvintet/hooks/useMyKvintet", () => ({
  useMyKvintet: () => mockUseMyKvintet(),
}))

vi.mock("@/features/kvintet/hooks/useMarkBeginsSeen", () => ({
  useMarkBeginsSeen: () => ({ mutate: mockMarkSeen }),
}))

vi.mock("@tanstack/react-router", () => ({
  Navigate: ({ to }: { to: string }) => <div data-testid="navigate">{to}</div>,
  Link: ({ children, to }: { children?: ReactNode; to: string }) => <a href={to}>{children}</a>,
}))

vi.mock("@blobatar/react/gaze", () => ({ useGaze: () => ({ ref: vi.fn() }) }))

const member = (id: string, name: string | null, isCurrentUser = false): KvintetMember => ({
  userId: id,
  username: null,
  name,
  role: null,
  teachTags: [],
  learnTags: [],
  interestTags: [],
  hasVoted: true,
  isCurrentUser,
})

const kvintet = (
  members: KvintetMember[],
  status: KvintetDetails["status"] = "ACTIVE",
  hasSeen = false,
) =>
  ({
    id: "k1",
    title: "AI v práci – co opravdu funguje",
    description: "Sdílíme prompty, které nám šetří čas.",
    cover: "data-ai",
    status,
    createdAt: "2026-10-21T10:00:00.000Z",
    activatedAt: "2026-10-22T16:00:00.000Z",
    commonPreferences: null,
    capacity: 5,
    openSeatsCount: 5 - members.length,
    members,
    voteStatus: {
      isOpen: false,
      minMembers: 3,
      canVote: false,
      userHasVoted: true,
      votedCount: 0,
      totalCount: 0,
    },
    beginsSeen: hasSeen,
  }) satisfies KvintetDetails

const give = (data: KvintetDetails | null | undefined, extra: object = {}) =>
  mockUseMyKvintet.mockReturnValue({
    data,
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn() as never,
    vote: vi.fn(),
    isVoting: false,
    voteError: null,
    leave: vi.fn(),
    isLeaving: false,
    leaveError: null,
    ...extra,
  })

const five = [
  member("u2", "Petr Svoboda"),
  member("u1", "Jana Nováková", true),
  member("u3", "Eva Horáková"),
  member("u4", "Ondřej Dvořák"),
  member("u5", "Lucie Králová"),
]

beforeEach(() => {
  mockUseMyKvintet.mockReset()
  mockMarkSeen.mockReset()
  // jsdom has no layout: give the cover a size so it draws its seats.
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    width: 640,
    height: 400,
  } as DOMRect)
})

describe("KvintetBeginsPage", () => {
  it("greets a full kvintet with first names, you first", () => {
    give(kvintet(five))

    const { container } = render(<KvintetBeginsPage ownSeed="jana" />)

    expect(
      screen.getByRole("heading", { level: 1, name: "There are five of you. The kvintet begins." }),
    ).toBeInTheDocument()
    expect(screen.getByText(/October 22.* · The fifth person joined/)).toBeInTheDocument()
    // Yours comes first, even though the server listed Petr first.
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Jana",
      "Petr",
      "Eva",
      "Ondřej",
      "Lucie",
    ])
    expect(container.querySelectorAll('[data-seat="free"]')).toHaveLength(0)
  })

  it("links to the group chat and to the members", () => {
    give(kvintet(five))

    render(<KvintetBeginsPage ownSeed="jana" />)

    expect(screen.getByRole("link", { name: "Open the chat" })).toHaveAttribute(
      "href",
      "/kvintet/messages",
    )
    expect(screen.getByRole("link", { name: "See members" })).toHaveAttribute("href", "/kvintet")
  })

  it("says how many there are and keeps free seats when fewer than five started", () => {
    give(kvintet(five.slice(0, 3)))

    const { container } = render(<KvintetBeginsPage ownSeed="jana" />)

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "There are three of you. The kvintet begins.",
      }),
    ).toBeInTheDocument()
    expect(screen.getByText(/The kvintet has started/)).toBeInTheDocument()
    expect(container.querySelectorAll('[data-seat="member"]')).toHaveLength(3)
    expect(container.querySelectorAll('[data-seat="free"]')).toHaveLength(2)
  })

  it("names no number when members have left an active kvintet", () => {
    give(kvintet(five.slice(0, 2)))

    const { container } = render(<KvintetBeginsPage ownSeed="jana" />)

    expect(
      screen.getByRole("heading", { level: 1, name: "The kvintet begins." }),
    ).toBeInTheDocument()
    expect(container.querySelectorAll('[data-seat="free"]')).toHaveLength(3)
  })

  it("falls back to the role, then to a numbered member, when there is no name", () => {
    give(kvintet([{ ...member("u1", null, true), role: "Designérka" }, member("u2", null)]))

    render(<KvintetBeginsPage ownSeed="jana" />)

    expect(screen.getByText("Designérka")).toBeInTheDocument()
    expect(screen.getByText("Member 2")).toBeInTheDocument()
  })

  it("treats an empty or blank name like a missing one", () => {
    give(kvintet([{ ...member("u1", "  ", true), role: "Designérka" }, member("u2", "")]))

    render(<KvintetBeginsPage ownSeed="jana" />)

    expect(screen.getByText("Designérka")).toBeInTheDocument()
    expect(screen.getByText("Member 2")).toBeInTheDocument()
  })

  it("tells the server the start was seen, but only while it has not been", () => {
    give(kvintet(five))
    const { unmount } = render(<KvintetBeginsPage ownSeed="jana" />)
    expect(mockMarkSeen).toHaveBeenCalledTimes(1)
    unmount()
    mockMarkSeen.mockClear()

    give(kvintet(five, "ACTIVE", true))
    render(<KvintetBeginsPage ownSeed="jana" />)
    expect(mockMarkSeen).not.toHaveBeenCalled()
  })

  it("sends a user without an active kvintet to Home", () => {
    give(null)
    const { unmount } = render(<KvintetBeginsPage ownSeed="jana" />)
    expect(screen.getByTestId("navigate")).toHaveTextContent(/^\/overview$/)
    unmount()

    give(kvintet(five, "FORMING"))
    render(<KvintetBeginsPage ownSeed="jana" />)
    expect(screen.getByTestId("navigate")).toHaveTextContent(/^\/overview$/)
    expect(mockMarkSeen).not.toHaveBeenCalled()
  })

  it("shows an error with a retry", () => {
    const refetch = vi.fn()
    give(undefined, { isError: true, refetch })

    render(<KvintetBeginsPage ownSeed="jana" />)

    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument()
  })
})
