import type { ReactNode } from "react"
import { act, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { BottomTabBar } from "@/components/TabBar/BottomTabBar"

const state = vi.hoisted(() => ({ pathname: "/overview" }))
const toastInfo = vi.hoisted(() => vi.fn())

vi.mock("sonner", () => ({ toast: { info: toastInfo } }))
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, ...props }: { children?: ReactNode; to: string }) => (
    <a
      {...props}
      href={to}
      // The router's own prop; it means nothing to the DOM.
      {...{ activeOptions: undefined }}
    >
      {children}
    </a>
  ),
  useRouterState: ({ select }: { select: (s: { location: { pathname: string } }) => unknown }) =>
    select({ location: { pathname: state.pathname } }),
}))

const CLOSED = "The chat opens when your kvintet starts."

const tabNames = () =>
  within(screen.getByRole("navigation", { name: "Main navigation" }))
    .getAllByRole("link")
    .map((tab) => tab.textContent)

describe("BottomTabBar", () => {
  beforeEach(() => {
    state.pathname = "/overview"
    toastInfo.mockReset()
  })
  afterEach(() => vi.unstubAllGlobals())

  it("has three tabs without a kvintet", () => {
    render(<BottomTabBar />)

    expect(tabNames()).toEqual(["Home", "Feed", "Profile"])
    expect(screen.getByRole("link", { name: "Feed" })).toHaveAttribute("href", "/kvintet/feed")
  })

  // Issue #243: a member can't browse the feed, so that place goes to the chat.
  it("gives a member the Kvintet and Chat tabs instead of Feed", () => {
    render(<BottomTabBar isMember />)

    expect(tabNames()).toEqual(["Home", "Kvintet", "Chat", "Profile"])
    expect(screen.getByRole("link", { name: "Kvintet" })).toHaveAttribute("href", "/kvintet")
    expect(screen.getByRole("link", { name: "Chat" })).toHaveAttribute("href", "/kvintet/messages")
  })

  it.each([
    ["/overview", "Home", "page"],
    ["/kvintet", "Kvintet", "page"],
    ["/kvintet/messages", "Chat", "page"],
    ["/kvintet/begins", "Kvintet", "true"],
    ["/profile", "Profile", "page"],
    ["/admin", "Profile", "true"],
  ])("on %s marks only %s as current for a member", (pathname, name, current) => {
    state.pathname = pathname
    render(<BottomTabBar isMember />)

    const marked = screen.getAllByRole("link").filter((tab) => tab.hasAttribute("aria-current"))
    expect(marked).toHaveLength(1)
    expect(marked[0]).toHaveTextContent(name)
    expect(marked[0]).toHaveAttribute("aria-current", current)
  })

  it("marks Feed as current on the feed", () => {
    state.pathname = "/kvintet/feed"
    render(<BottomTabBar />)

    expect(screen.getByRole("link", { name: "Feed" })).toHaveAttribute("aria-current", "page")
  })

  it("marks nothing on a public page", () => {
    state.pathname = "/privacy"
    render(<BottomTabBar isMember />)

    expect(screen.getAllByRole("link").filter((t) => t.hasAttribute("aria-current"))).toEqual([])
  })

  it("shows the unread count on the Chat tab and reads it out", () => {
    render(
      <BottomTabBar
        isMember
        unreadCount={2}
      />,
    )

    const tab = screen.getByRole("link", { name: /Chat/ })
    expect(within(tab).getByText("2 unread messages")).toBeInTheDocument()
    expect(within(tab).getByText("2")).toHaveAttribute("aria-hidden", "true")
    expect(screen.getByRole("link", { name: "Kvintet" })).toBeInTheDocument()
  })

  it("shows no badge with nothing unread", () => {
    render(
      <BottomTabBar
        isMember
        unreadCount={0}
      />,
    )

    expect(screen.queryByText(/unread/)).not.toBeInTheDocument()
  })

  it("keeps the Chat tab faded while the kvintet is forming and says why when tapped", async () => {
    render(
      <BottomTabBar
        isMember
        isChatOpen={false}
      />,
    )

    const chat = screen.getByRole("button", { name: "Chat" })
    expect(chat).toHaveAttribute("aria-disabled", "true")
    expect(chat).toHaveAccessibleDescription(CLOSED)

    await userEvent.click(chat)
    expect(toastInfo).toHaveBeenCalledWith(CLOSED, expect.anything())
  })

  it("is walked through with the keyboard in the order shown", async () => {
    render(
      <BottomTabBar
        isMember
        isChatOpen={false}
      />,
    )

    for (const name of ["Home", "Kvintet", "Chat", "Profile"]) {
      await userEvent.tab()
      expect(document.activeElement).toHaveTextContent(name)
    }
  })

  it("gets out of the way while the keyboard is open", () => {
    const viewport = Object.assign(new EventTarget(), { height: 800, offsetTop: 0, scale: 1 })
    vi.stubGlobal("visualViewport", viewport)
    vi.stubGlobal("innerHeight", 800)
    render(<BottomTabBar />)
    const bar = screen.getByRole("navigation")
    expect(bar).not.toHaveAttribute("hidden")

    act(() => {
      viewport.height = 500
      viewport.dispatchEvent(new Event("resize"))
    })

    expect(bar).toHaveAttribute("hidden")
  })
})
