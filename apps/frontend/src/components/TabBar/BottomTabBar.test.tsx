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

const REASON = "You're already in a kvintet, so you can't browse others."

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

  it("adds the Kvintet tab for a member", () => {
    render(<BottomTabBar isMember />)

    expect(tabNames()).toEqual(["Home", "Kvintet", "Feed", "Profile"])
    expect(screen.getByRole("link", { name: "Kvintet" })).toHaveAttribute("href", "/kvintet")
  })

  it.each([
    ["/overview", "Home", "page"],
    ["/kvintet", "Kvintet", "page"],
    ["/kvintet/messages", "Kvintet", "true"],
    ["/kvintet/begins", "Kvintet", "true"],
    ["/kvintet/feed", "Feed", "page"],
    ["/profile", "Profile", "page"],
    ["/admin", "Profile", "true"],
  ])("on %s marks only %s as current", (pathname, name, current) => {
    state.pathname = pathname
    render(<BottomTabBar isMember />)

    const marked = screen.getAllByRole("link").filter((tab) => tab.hasAttribute("aria-current"))
    expect(marked).toHaveLength(1)
    expect(marked[0]).toHaveTextContent(name)
    expect(marked[0]).toHaveAttribute("aria-current", current)
  })

  it("marks nothing on a public page", () => {
    state.pathname = "/privacy"
    render(<BottomTabBar isMember />)

    expect(screen.getAllByRole("link").filter((t) => t.hasAttribute("aria-current"))).toEqual([])
  })

  it("shows the unread count on the Kvintet tab and reads it out", () => {
    render(
      <BottomTabBar
        isMember
        unreadCount={2}
      />,
    )

    const tab = screen.getByRole("link", { name: /Kvintet/ })
    expect(within(tab).getByText("2 unread messages")).toBeInTheDocument()
    expect(within(tab).getByText("2")).toHaveAttribute("aria-hidden", "true")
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

  it("keeps an unavailable Feed in place and says why when tapped", async () => {
    render(
      <BottomTabBar
        isMember
        navDisabled={{ "/kvintet/feed": REASON }}
      />,
    )

    const feed = screen.getByRole("button", { name: "Feed" })
    expect(feed).toHaveAttribute("aria-disabled", "true")
    expect(feed).toHaveAccessibleDescription(REASON)

    await userEvent.click(feed)
    expect(toastInfo).toHaveBeenCalledWith(REASON, expect.anything())
  })

  it("is walked through with the keyboard in the order shown", async () => {
    render(
      <BottomTabBar
        isMember
        navDisabled={{ "/kvintet/feed": REASON }}
      />,
    )

    for (const name of ["Home", "Kvintet", "Feed", "Profile"]) {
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
