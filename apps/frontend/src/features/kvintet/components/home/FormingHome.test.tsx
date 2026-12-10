import type { ReactNode } from "react"
import { render, screen, within } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { makeKvintetDetails, makeMember } from "@/test/fixtures"

import { FormingHome } from "@/features/kvintet/components/home/FormingHome"

vi.mock("@blobatar/react/gaze", () => ({ useGaze: () => ({ ref: vi.fn() }) }))
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children?: ReactNode; to: string }) => <a href={to}>{children}</a>,
}))

beforeEach(() => {
  // jsdom has no layout: give the cover a size so it draws its seats.
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    width: 480,
    height: 288,
  } as DOMRect)
})

describe("FormingHome", () => {
  it("greets, says the kvintet is forming and has a single h1", () => {
    render(
      <FormingHome
        kvintet={makeKvintetDetails()}
        firstName="Jana"
        ownSeed="jana"
      />,
    )

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1)
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Hi, Jana")
    expect(screen.getByText("Your kvintet is forming.")).toBeInTheDocument()
  })

  it("tells seats and votes in the hero and leads to the kvintet page", () => {
    render(
      <FormingHome
        kvintet={makeKvintetDetails()}
        ownSeed="jana"
      />,
    )

    const hero = screen.getByRole("region", { name: "AI at work – what really works" })
    expect(within(hero).getByText("YOUR KVINTET · FORMING")).toBeInTheDocument()
    expect(
      within(hero).getByText(
        "4 of 5 seats are taken and 3 of 4 want to start. Open your kvintet to vote or see who is in.",
      ),
    ).toBeInTheDocument()
    expect(within(hero).getByRole("link", { name: "Open your kvintet" })).toHaveAttribute(
      "href",
      "/kvintet",
    )
  })

  it("shows the seats, the vote as a progress bar and what to do next", () => {
    render(
      <FormingHome
        kvintet={makeKvintetDetails()}
        ownSeed="jana"
      />,
    )

    expect(screen.getByRole("heading", { level: 3, name: "Seats" })).toBeInTheDocument()
    expect(screen.getByText("4 of 5 taken")).toBeInTheDocument()
    const bar = screen.getByRole("progressbar", { name: "Voting" })
    expect(bar).toHaveAttribute("aria-valuenow", "3")
    expect(bar).toHaveAttribute("aria-valuemax", "4")
    expect(screen.getByText("3 of 4 want to start")).toBeInTheDocument()
    expect(screen.getByText("Open the kvintet to vote")).toBeInTheDocument()
  })

  it("with fewer than three people there is nothing to vote on yet", () => {
    render(
      <FormingHome
        kvintet={makeKvintetDetails({
          members: [
            makeMember({ userId: "u1", isCurrentUser: true }),
            makeMember({ userId: "u2", name: "Petr" }),
          ],
          voteStatus: {
            isOpen: false,
            minMembers: 3,
            canVote: false,
            userHasVoted: false,
            votedCount: 0,
            totalCount: 2,
          },
        })}
        ownSeed="jana"
      />,
    )

    expect(
      screen.getByText("2 of 5 seats are taken. Open your kvintet to see who is in."),
    ).toBeInTheDocument()
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument()
    expect(screen.getByText("Waiting for more people")).toBeInTheDocument()
  })

  it("after you voted it says that the others are being waited for", () => {
    render(
      <FormingHome
        kvintet={makeKvintetDetails({
          voteStatus: {
            isOpen: true,
            minMembers: 3,
            canVote: false,
            userHasVoted: true,
            votedCount: 4,
            totalCount: 4,
          },
        })}
        ownSeed="jana"
      />,
    )

    expect(screen.getByText("You voted to start. Waiting for the others.")).toBeInTheDocument()
    expect(screen.queryByText("Open the kvintet to vote")).not.toBeInTheDocument()
  })
})
