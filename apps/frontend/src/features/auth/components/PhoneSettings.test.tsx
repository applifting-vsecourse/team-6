import type { ReactNode } from "react"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { SUPPORT_EMAIL } from "@/config/support"

import { PhoneSettings } from "@/features/auth/components/PhoneSettings"

const useSession = vi.fn<() => { user: { id: string; role?: string } | null }>()
const signOut = vi.fn()
const replayTour = vi.fn()

vi.mock("@/features/auth/hooks/useSession", () => ({ useSession: () => useSession() }))
vi.mock("@/features/auth/hooks/useSignOut", () => ({
  useSignOut: () => ({ mutate: signOut, isPending: false }),
}))
vi.mock("@/components/Mascot/MascotContext", () => ({
  useMascotContext: () => ({ replayTour }),
  useMascotAnchor: () => [vi.fn(), false],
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
}))

describe("PhoneSettings", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useSession.mockReturnValue({ user: { id: "u1" } })
  })

  it("holds what the phone menu held: language, theme and the footer's links", () => {
    render(<PhoneSettings />)

    expect(screen.getByRole("heading", { name: "Settings" })).toBeInTheDocument()
    expect(screen.getByRole("radiogroup", { name: "Language" })).toBeInTheDocument()
    expect(screen.getByRole("radiogroup", { name: "Theme" })).toBeInTheDocument()
    for (const [name, href] of [
      ["How Kvintet works", "/how-it-works"],
      ["Community rules", "/code-of-conduct"],
      ["Privacy", "/privacy"],
      ["Support", `mailto:${SUPPORT_EMAIL}`],
    ]) {
      expect(screen.getByRole("link", { name })).toHaveAttribute("href", href)
    }
  })

  // DESIGN.md: never a card inside a card, and the rows are already boxed.
  it("is not a card itself", () => {
    render(<PhoneSettings />)

    const section = screen.getByRole("region", { name: "Settings" })
    expect(section).not.toHaveClass("border")
    expect(section).not.toHaveClass("bg-card")
  })

  it("replays the tour and signs out", async () => {
    render(<PhoneSettings />)

    await userEvent.click(screen.getByRole("button", { name: "Replay the tour" }))
    expect(replayTour).toHaveBeenCalled()

    await userEvent.click(screen.getByRole("button", { name: "Sign out" }))
    expect(signOut).toHaveBeenCalled()
  })

  it("gives the way to the admin page to an admin only", () => {
    const { unmount } = render(<PhoneSettings />)
    expect(screen.queryByRole("link", { name: "Admin" })).not.toBeInTheDocument()
    unmount()

    useSession.mockReturnValue({ user: { id: "u1", role: "admin" } })
    render(<PhoneSettings />)
    expect(screen.getByRole("link", { name: "Admin" })).toHaveAttribute("href", "/admin")
  })
})
