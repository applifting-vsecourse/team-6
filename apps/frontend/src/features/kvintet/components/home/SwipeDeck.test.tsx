import type { ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { makeFeedKvintet } from "@/test/fixtures"

import type { FeedKvintet } from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { SwipeDeck } from "@/features/kvintet/components/home/SwipeDeck"

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children?: ReactNode; to: string }) => <a href={to}>{children}</a>,
}))

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    width: 350,
    height: 200,
  } as DOMRect)
})

const items = [
  makeFeedKvintet({ id: "f1", title: "AI at work" }),
  makeFeedKvintet({ id: "f2", title: "From Excel to Python" }),
  makeFeedKvintet({ id: "f3", title: "Public speaking" }),
]

const renderDeck = (
  list: FeedKvintet[] = items,
  props: { onJoin?: (id: string) => void; onStartOwn?: () => void } = {},
) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SwipeDeck
        items={list}
        joiningId={null}
        onJoin={props.onJoin ?? vi.fn()}
        onStartOwn={props.onStartOwn ?? vi.fn()}
      />
    </QueryClientProvider>,
  )

/** One finger, one horizontal move. */
const drag = (from: number, to: number) => {
  const card = screen.getByRole("article")
  fireEvent.pointerDown(card, { clientX: from, clientY: 100, pointerId: 1 })
  fireEvent.pointerMove(card, { clientX: to, clientY: 100, pointerId: 1 })
  fireEvent.pointerUp(card, { clientX: to, clientY: 100, pointerId: 1 })
}

const title = () => screen.getByRole("article").querySelector("h2")?.textContent

describe("SwipeDeck", () => {
  it("says so when the members share no time", () => {
    renderDeck([
      makeFeedKvintet({
        commonAvailability: {
          mornings: false,
          afternoons: false,
          evenings: false,
          weekdays: false,
          weekends: false,
        },
        meetingFrequency: null,
      }),
    ])

    expect(within(screen.getByRole("article")).getByText("No shared time yet")).toBeInTheDocument()
  })

  it("shows the first kvintet and where you are in the deck", () => {
    renderDeck()

    expect(screen.getByText("1 OF 3")).toBeInTheDocument()
    expect(title()).toBe("AI at work")
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1")
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuemax", "3")
    expect(screen.getByRole("link", { name: "See as list" })).toHaveAttribute(
      "href",
      "/kvintet/feed",
    )
  })

  it("moves on to the next kvintet when the card is dragged far enough to the left", () => {
    renderDeck()

    drag(300, 180)

    expect(screen.getByText("2 OF 3")).toBeInTheDocument()
    expect(title()).toBe("From Excel to Python")
  })

  it("springs back when the drag is short", () => {
    renderDeck()

    drag(300, 270)

    expect(screen.getByText("1 OF 3")).toBeInTheDocument()
    expect(title()).toBe("AI at work")
  })

  it("goes back with a drag to the right, and does nothing on the first card", () => {
    renderDeck()
    drag(100, 250)
    expect(screen.getByText("1 OF 3")).toBeInTheDocument()

    drag(300, 180)
    drag(100, 250)

    expect(screen.getByText("1 OF 3")).toBeInTheDocument()
  })

  it("leaves a vertical scroll to the browser", () => {
    renderDeck()

    expect(screen.getByRole("article")).toHaveClass("touch-pan-y")
  })

  it("moves with the buttons, for keyboard and screen reader users", async () => {
    renderDeck()

    await userEvent.click(screen.getByRole("button", { name: "Next kvintet" }))
    expect(screen.getByText("2 OF 3")).toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: "Previous kvintet" }))
    expect(screen.getByText("1 OF 3")).toBeInTheDocument()
  })

  it("has no Previous button to press on the first card", () => {
    renderDeck()

    expect(screen.getByRole("button", { name: "Previous kvintet" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Next kvintet" })).toBeEnabled()
  })

  it("moves keyboard focus to the end card's heading when the last card is passed", async () => {
    renderDeck(items.slice(0, 1))
    const next = screen.getByRole("button", { name: "Next kvintet" })
    next.focus()

    await userEvent.keyboard("{Enter}")

    expect(screen.getByRole("heading", { name: "That’s all for now" })).toHaveFocus()
  })

  it("opens the details sheet with its button and on a tap on the card", async () => {
    renderDeck()

    await userEvent.click(screen.getByRole("button", { name: "View AI at work" }))
    expect(await screen.findByRole("dialog")).toBeInTheDocument()
    await userEvent.keyboard("{Escape}")

    const card = screen.getByRole("article")
    fireEvent.pointerDown(card, { clientX: 100, clientY: 100, pointerId: 1 })
    fireEvent.pointerUp(card, { clientX: 100, clientY: 100, pointerId: 1 })
    expect(await screen.findByRole("dialog")).toBeInTheDocument()
  })

  it("ends with a card that says so, and can start over", async () => {
    renderDeck()
    drag(300, 180)
    drag(300, 180)
    drag(300, 180)

    expect(screen.getByText("3 OF 3 · ALL SEEN")).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "That’s all for now" })).toBeInTheDocument()
    expect(screen.getByText(/You’ve seen all 3 kvintets that fit you\./)).toBeInTheDocument()

    await userEvent.click(screen.getByRole("button", { name: "Go through them again" }))
    expect(screen.getByText("1 OF 3")).toBeInTheDocument()
  })

  it("keeps the Details button inside the card, and one press opens the sheet once", async () => {
    renderDeck()
    const card = screen.getByRole("article")

    await userEvent.click(within(card).getByRole("button", { name: "View AI at work" }))

    expect(await screen.findByRole("dialog")).toBeInTheDocument()
  })

  it("uncovers the next kvintet under a card dragged left, the previous one dragged right", () => {
    renderDeck()
    const under = () => document.querySelector("[data-under-card]")
    const hold = (from: number, to: number) => {
      const card = screen.getByRole("article")
      fireEvent.pointerDown(card, { clientX: from, clientY: 100, pointerId: 1 })
      fireEvent.pointerMove(card, { clientX: to, clientY: 100, pointerId: 1 })
    }
    expect(under()).toBeNull()

    hold(300, 250)
    expect(under()).toHaveTextContent("From Excel to Python")
    fireEvent.pointerCancel(screen.getByRole("article"))
    expect(under()).toBeNull()

    // Nothing before the first card.
    hold(100, 150)
    expect(under()).toBeNull()
    fireEvent.pointerCancel(screen.getByRole("article"))

    drag(300, 180)
    hold(100, 150)
    expect(under()).toHaveTextContent("AI at work")
  })

  it("uncovers the end of the deck under the last card", () => {
    renderDeck(items.slice(0, 1))
    const card = screen.getByRole("article")

    fireEvent.pointerDown(card, { clientX: 300, clientY: 100, pointerId: 1 })
    fireEvent.pointerMove(card, { clientX: 220, clientY: 100, pointerId: 1 })

    expect(document.querySelector("[data-under-card]")).toHaveTextContent("That’s all for now")
  })

  it("does not move the card for a drag inside the open details sheet", async () => {
    renderDeck()
    await userEvent.click(screen.getByRole("button", { name: "View AI at work" }))
    const sheet = await screen.findByRole("dialog")

    fireEvent.pointerDown(sheet, { clientX: 300, clientY: 100, pointerId: 1 })
    fireEvent.pointerMove(sheet, { clientX: 100, clientY: 100, pointerId: 1 })
    fireEvent.pointerUp(sheet, { clientX: 100, clientY: 100, pointerId: 1 })

    expect(screen.getByText("1 OF 3")).toBeInTheDocument()
    expect(document.querySelector("[data-under-card]")).toBeNull()
  })

  it("with one kvintet it reads 1 OF 1 and the next swipe is the end card", () => {
    renderDeck(items.slice(0, 1))
    expect(screen.getByText("1 OF 1")).toBeInTheDocument()

    drag(300, 180)

    expect(screen.getByText("1 OF 1 · ALL SEEN")).toBeInTheDocument()
    expect(screen.getByText(/You’ve seen all 1 kvintet that fits you\./)).toBeInTheDocument()
  })

  it("offers to start your own, under the card and on the end card", async () => {
    const onStartOwn = vi.fn()
    renderDeck(items, { onStartOwn })

    const block = screen.getByText("Nothing caught your eye?").closest("section")!
    await userEvent.click(within(block).getByRole("button", { name: "Start your own" }))
    expect(onStartOwn).toHaveBeenCalledOnce()

    drag(300, 180)
    drag(300, 180)
    drag(300, 180)
    await userEvent.click(screen.getByRole("button", { name: "Start your own" }))
    expect(onStartOwn).toHaveBeenCalledTimes(2)
    expect(screen.getByRole("link", { name: "Open the kvintet feed" })).toHaveAttribute(
      "href",
      "/kvintet/feed",
    )
  })
})
