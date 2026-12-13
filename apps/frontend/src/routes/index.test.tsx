import type { ComponentType, ReactNode } from "react"
import { act, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { MascotProvider, useMascotContext } from "@/components/Mascot/MascotContext"
import { Route } from "@/routes/index"

// The gaze driver needs browser APIs jsdom lacks (matchMedia, ResizeObserver).
vi.mock("@blobatar/react/gaze", () => ({ useGaze: () => ({ ref: vi.fn() }) }))

const session = vi.hoisted(() => ({ user: null as { id: string } | null }))

vi.mock("@/features/auth/hooks/useSession", () => ({ useSession: () => session }))
// The header has its own tests; this page only needs its content and links.
vi.mock("@/app/SiteHeader", () => ({ SiteHeader: () => null }))
const membership = vi.hoisted(() => ({
  isMember: false,
  isPending: false,
  isEnabled: undefined as boolean | undefined,
}))
vi.mock("@/features/kvintet/hooks/useKvintetMembership", () => ({
  useKvintetMembership: (isEnabled: boolean) => {
    membership.isEnabled = isEnabled
    return membership
  },
}))
const onboarding = vi.hoisted(() => ({ isOnboarded: true, isLoading: false, isError: false }))
vi.mock("@/features/profile/hooks/useOnboardingState", () => ({
  useOnboardingState: () => onboarding,
}))
// The strip has its own tests and fetches; here only who gets it, and with which button, matters.
vi.mock("@/features/kvintet/components/landing/FormingStrip", () => ({
  FormingStrip: ({ canJoin }: { canJoin?: boolean }) => (
    <p>forming strip: {canJoin ? "details" : "sign up"}</p>
  ),
}))
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, className }: { children?: ReactNode; to: string; className?: string }) => (
    <a
      href={to}
      className={className}
    >
      {children}
    </a>
  ),
  createFileRoute: () => (options: object) => ({ options }),
}))

const LandingPage = Route.options.component as ComponentType

// The hero's button comes first; the closing "Ready to find your four?" has one too.
const heroCreateAccount = () => {
  const [hero] = screen.getAllByRole("link", { name: "Create account" })
  if (!hero) throw new Error("no Create account link")
  return hero
}

function MascotProbe() {
  const stage = useMascotContext()?.stage
  return (
    <p data-testid="mascot">
      {stage
        ? `${stage.anchorId}: ${stage.bubble?.text ?? "silent"}${stage.bubble?.prefer ? ` (${stage.bubble.prefer})` : ""}`
        : "none"}
    </p>
  )
}

describe("LandingPage", () => {
  beforeEach(() => {
    session.user = null
    membership.isMember = false
    membership.isPending = false
    Object.assign(onboarding, { isOnboarded: true, isLoading: false, isError: false })
  })

  // Issue #243: the server answers 403 until onboarding is finished. A query that is switched off
  // stays pending, which must not hide the strip.
  it("shows the strip to someone still in onboarding, without asking about membership", () => {
    session.user = { id: "u1" }
    onboarding.isOnboarded = false
    membership.isPending = true

    render(<LandingPage />)

    expect(membership.isEnabled).toBe(false)
    expect(screen.getByText("forming strip: details")).toBeInTheDocument()
  })

  it.each([
    ["loading", { isLoading: true }],
    ["failed", { isError: true }],
  ])("holds the strip back while the profile is %s, so a member never sees it", (_state, given) => {
    session.user = { id: "u1" }
    Object.assign(onboarding, { isOnboarded: false, ...given })

    render(<LandingPage />)

    expect(screen.queryByText(/forming strip/)).not.toBeInTheDocument()
  })

  it("offers an account and sign-in to someone signed out", () => {
    render(<LandingPage />)

    expect(heroCreateAccount()).toHaveAttribute("href", "/signup")
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login")
    expect(screen.queryByRole("link", { name: "Go to Home" })).not.toBeInTheDocument()
  })

  it("puts the yellow mascot on the corner of the button, silent until it is pointed at", () => {
    render(
      <MascotProvider>
        <MascotProbe />
        <LandingPage />
      </MascotProvider>,
    )

    expect(screen.getByTestId("mascot")).toHaveTextContent("landing-cta: silent")
  })

  it("greets while the button is hovered and goes quiet when the pointer leaves", async () => {
    const user = userEvent.setup()
    render(
      <MascotProvider>
        <MascotProbe />
        <LandingPage />
      </MascotProvider>,
    )
    const button = heroCreateAccount()

    await user.hover(button)
    expect(screen.getByTestId("mascot")).toHaveTextContent("landing-cta: Let's get started!")

    await user.unhover(button)
    expect(screen.getByTestId("mascot")).toHaveTextContent("landing-cta: silent")
  })

  describe("on a wide screen", () => {
    beforeEach(() => {
      window.matchMedia = ((query: string) => ({
        matches: query === "(min-width: 768px)",
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      })) as unknown as typeof window.matchMedia
    })
    afterEach(() => void Reflect.deleteProperty(window, "matchMedia"))

    it("greets below the mascot, off the subtitle above the buttons", async () => {
      const user = userEvent.setup()
      render(
        <MascotProvider>
          <MascotProbe />
          <LandingPage />
        </MascotProvider>,
      )

      await user.hover(heroCreateAccount())

      expect(screen.getByTestId("mascot")).toHaveTextContent("Let's get started! (below)")
    })
  })

  describe("on a phone, which has nothing to hover with", () => {
    beforeEach(() => {
      vi.useFakeTimers()
      window.matchMedia = ((query: string) => ({
        matches: query === "(hover: none)",
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      })) as unknown as typeof window.matchMedia
    })
    afterEach(() => {
      vi.useRealTimers()
      // jsdom has none of its own.
      Reflect.deleteProperty(window, "matchMedia")
    })

    it("greets for a moment when the page opens, then goes quiet", () => {
      render(
        <MascotProvider>
          <MascotProbe />
          <LandingPage />
        </MascotProvider>,
      )
      // Below would cover the stacked sign-in button there.
      expect(screen.getByTestId("mascot")).toHaveTextContent("Let's get started! (above)")

      act(() => void vi.advanceTimersByTime(4100))

      expect(screen.getByTestId("mascot")).toHaveTextContent("landing-cta: silent")
    })

    it("greets again for a moment after a tap", () => {
      render(
        <MascotProvider>
          <MascotProbe />
          <LandingPage />
        </MascotProvider>,
      )
      act(() => void vi.advanceTimersByTime(4100))
      const button = heroCreateAccount()

      fireEvent.pointerEnter(button, { pointerType: "touch" })
      expect(screen.getByTestId("mascot")).toHaveTextContent("landing-cta: Let's get started!")

      // A finger never "leaves" the way a mouse does, so the greeting must go by itself.
      act(() => void vi.advanceTimersByTime(4100))
      expect(screen.getByTestId("mascot")).toHaveTextContent("landing-cta: silent")
    })
  })

  it("greets a keyboard user who focuses the button too", async () => {
    const user = userEvent.setup()
    render(
      <MascotProvider>
        <MascotProbe />
        <LandingPage />
      </MascotProvider>,
    )

    await user.tab()
    // The page's first stop may be another control; tab on until the button has focus.
    for (let i = 0; i < 5 && document.activeElement?.textContent !== "Create account"; i++) {
      await user.tab()
    }

    expect(screen.getByTestId("mascot")).toHaveTextContent("landing-cta: Let's get started!")
  })

  it("keeps the mascot away from someone who already has an account", () => {
    session.user = { id: "u1" }
    render(
      <MascotProvider>
        <MascotProbe />
        <LandingPage />
      </MascotProvider>,
    )

    expect(screen.getByTestId("mascot")).toHaveTextContent("none")
  })

  it("sends someone signed in to the overview and offers no account", () => {
    session.user = { id: "u1" }
    render(<LandingPage />)

    const home = screen.getAllByRole("link", { name: "Go to Home" })
    expect(home).toHaveLength(2)
    for (const link of home) expect(link).toHaveAttribute("href", "/overview")
    expect(screen.queryByRole("link", { name: "Create account" })).not.toBeInTheDocument()
    expect(screen.queryByRole("link", { name: "Sign in" })).not.toBeInTheDocument()
  })

  it("shows the forming strip and the closing sign-up to a visitor", () => {
    render(<LandingPage />)

    expect(screen.getByText("forming strip: sign up")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { level: 2, name: "Ready to find your four?" }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole("link", { name: "Create account" })).toHaveLength(2)
    expect(screen.getByRole("link", { name: "Read the rules" })).toHaveAttribute(
      "href",
      "/code-of-conduct",
    )
  })

  // #248. jsdom applies no CSS, so the class is what can be checked here; Selenium checks the phone.
  it("leaves the closing sign-up out on a phone, where the pinned bar offers it", () => {
    render(<LandingPage />)

    const heading = screen.getByRole("heading", { level: 2, name: "Ready to find your four?" })
    expect(heading.closest("section")).toHaveClass("max-md:hidden")
  })

  it("shows someone signed in the same page, with the details of each kvintet", () => {
    session.user = { id: "u1" }
    render(<LandingPage />)

    expect(screen.getByText("forming strip: details")).toBeInTheDocument()
    expect(
      screen.getByRole("heading", { level: 2, name: "Ready to find your four?" }),
    ).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Read the rules" })).toBeInTheDocument()
  })

  it.each([
    ["is in a kvintet", { isMember: true, isPending: false }],
    ["may be in one, still loading", { isMember: false, isPending: true }],
  ])("shows no other kvintets to someone who %s", (_, state) => {
    session.user = { id: "u1" }
    Object.assign(membership, state)
    render(<LandingPage />)

    expect(screen.queryByText(/forming strip/)).not.toBeInTheDocument()
  })

  describe("once the hero's buttons have scrolled out", () => {
    let report: IntersectionObserverCallback = () => undefined
    beforeEach(() =>
      vi.stubGlobal(
        "IntersectionObserver",
        class {
          observe = vi.fn()
          disconnect = vi.fn()
          constructor(callback: IntersectionObserverCallback) {
            report = callback
          }
        },
      ),
    )
    afterEach(() => vi.unstubAllGlobals())

    const scroll = (isIntersecting: boolean, top: number) =>
      act(() =>
        report(
          [
            { isIntersecting, boundingClientRect: { top } },
          ] as unknown as IntersectionObserverEntry[],
          {} as IntersectionObserver,
        ),
      )
    it.each([
      ["a visitor", null, "Create account", "/signup"],
      ["someone signed in", { id: "u1" }, "Go to Home", "/overview"],
    ])("keeps a button within reach of %s", (_, user, name, href) => {
      session.user = user
      // The video observes too; a child's effects run first, so `report` ends up the hero's.
      render(<LandingPage />)
      expect(screen.queryByText("Find your kvintet")).not.toBeInTheDocument()

      // 16px from the top: already gone under the header, as a single short button would be.
      scroll(false, 16)

      const bar = screen.getByText("Find your kvintet").parentElement!
      expect(within(bar).getByRole("link", { name })).toHaveAttribute("href", href)
      // Above the phone's tab bar, which is fixed over the bottom edge.
      expect(bar).toHaveClass("bottom-[var(--tab-bar-h,0px)]")

      scroll(true, 80)
      expect(screen.queryByText("Find your kvintet")).not.toBeInTheDocument()
    })
  })

  it("shows the two-line headline, the core-idea animation and the video", () => {
    render(<LandingPage />)

    const title = screen.getByRole("heading", { level: 1 })
    expect(title).toHaveTextContent("Five people. One Kvintet.")
    expect(title).toHaveTextContent("Learn from each other.")
    expect(screen.getByRole("img", { name: /find(s)? a kvintet/i })).toBeInTheDocument()
    expect(screen.getByRole("heading", { level: 2, name: "See how it works" })).toBeInTheDocument()
    expect(screen.getByRole("group", { name: "Kvintet in one minute" })).toBeInTheDocument()
    expect(screen.queryByText("Tell us about you", { selector: "h3" })).not.toBeInTheDocument()
  })
})
