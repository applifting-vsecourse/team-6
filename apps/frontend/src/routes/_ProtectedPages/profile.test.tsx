import type { ComponentType, ReactNode } from "react"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { SUPPORT_EMAIL } from "@/config/support"
import { makeProfile } from "@/test/fixtures"

import type { useProfile } from "@/features/profile/hooks/useProfile"

import { Route } from "./profile"

vi.mock("@blobatar/react/gaze", () => ({ useGaze: () => ({ ref: vi.fn() }) }))

vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  Link: ({
    children,
    to,
    search,
    className,
  }: {
    children?: ReactNode
    to: string
    search?: { page: string; from?: string }
    className?: string
  }) => (
    <a
      href={search ? `${to}?${new URLSearchParams(search)}` : to}
      className={className}
    >
      {children}
    </a>
  ),
}))

const mockUseProfile = vi.fn<(...args: unknown[]) => ReturnType<typeof useProfile>>()
vi.mock("@/features/profile/hooks/useProfile", () => ({
  useProfile: (...args: unknown[]) => mockUseProfile(...args),
}))

vi.mock("@/features/account/hooks/useDeleteAccount", () => ({
  useDeleteAccount: () => ({ mutate: vi.fn(), isPending: false }),
}))

// Covered by its own test; here only that the page carries it.
vi.mock("@/features/auth/components/PhoneSettings", () => ({
  PhoneSettings: () => <div data-testid="phone-settings" />,
}))

// Fetches its own status; covered by StudentStatusSection.test.tsx.
vi.mock("@/features/student/components/StudentStatusSection", () => ({
  StudentStatusSection: () => null,
}))
// Fetches its own status; covered by BillingSection.test.tsx.
vi.mock("@/features/billing/components/BillingSection", () => ({
  BillingSection: () => null,
}))

const jana = { id: "u-1", name: "Jana Nováková", username: "jana.novakova" }
let user = jana
vi.mock("@/features/auth/hooks/useSession", () => ({ useSession: () => ({ user }) }))

const ProfilePage = (Route as unknown as { options: { component: ComponentType } }).options
  .component

const mockProfileData = (
  overrides?: Partial<ReturnType<typeof useProfile>>,
): ReturnType<typeof useProfile> => ({
  profile: makeProfile(),
  isLoading: false,
  isError: false,
  error: null,
  refetch: vi.fn().mockResolvedValue({}),
  ...overrides,
})

describe("ProfilePage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    user = jana
    mockUseProfile.mockReturnValue(mockProfileData())
  })

  it("asks for the profile by user id, to hit the query cache warmed by the loader", () => {
    render(<ProfilePage />)

    expect(mockUseProfile).toHaveBeenCalledWith("u-1")
  })

  it("lists every answer with an edit link to its own onboarding page, in their order", () => {
    render(<ProfilePage />)

    expect(screen.getByRole("heading", { level: 1, name: "Jana Nováková" })).toBeInTheDocument()
    // Every onboarding page except the summary has one.
    const pages = [
      "role",
      "teach",
      "learn",
      "interests",
      "days",
      "time",
      "place",
      "expectations",
      "frequency",
      "note",
    ]
    expect(
      screen.getAllByRole("link", { name: "Edit" }).map((link) => link.getAttribute("href")),
    ).toEqual(pages.map((page) => `/onboarding?page=${page}&from=profile`))
  })

  it("gives each tag section its own tags", () => {
    render(<ProfilePage />)

    const section = (name: string) => screen.getByRole("heading", { name }).closest("section")
    expect(section("I can teach")).toHaveTextContent("Excel")
    expect(section("I want to learn")).toHaveTextContent("Python")
    expect(section("I'm interested in")).toHaveTextContent("Running")
  })

  it("shows only skeletons while loading", () => {
    mockUseProfile.mockReturnValue(mockProfileData({ profile: null, isLoading: true }))

    const { container } = render(<ProfilePage />)

    expect(container.querySelectorAll("[data-slot=skeleton]").length).toBeGreaterThan(0)
    expect(screen.queryByRole("heading")).not.toBeInTheDocument()
  })

  it("shows the error and loads again on retry", async () => {
    const refetch = vi.fn().mockResolvedValue({})
    mockUseProfile.mockReturnValue(
      mockProfileData({ profile: null, isError: true, error: new Error("Server error"), refetch }),
    )

    render(<ProfilePage />)

    expect(screen.getByText("Couldn't load profile")).toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: "Try again" }))
    expect(refetch).toHaveBeenCalledOnce()
  })

  it("draws the face from the user id when the username is empty", () => {
    const faceOf = (as: typeof jana) => {
      user = as
      const { container, unmount } = render(<ProfilePage />)
      const face = container.querySelector("[data-slot=avatar]")!.innerHTML
      unmount()
      // React's generated ids differ between renders.
      return face.replace(/(id="|url\(#|href="#)[^")]*/g, "$1")
    }

    expect(faceOf({ ...jana, username: "" })).toBe(faceOf({ ...jana, username: jana.id }))
    expect(faceOf({ ...jana, username: "" })).not.toBe(faceOf(jana))
  })

  it("carries the phone's settings, ahead of deleting the account", () => {
    render(<ProfilePage />)

    const settings = screen.getByTestId("phone-settings")
    const danger = screen.getByRole("button", { name: "Delete account" })
    expect(settings.compareDocumentPosition(danger)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })

  it("tells where to ask for a copy of the stored data, without offering a download", () => {
    render(<ProfilePage />)

    const heading = screen.getByRole("heading", { level: 2, name: "Your data" })
    const section = within(heading.closest("section")!)
    expect(section.getByRole("link", { name: SUPPORT_EMAIL })).toHaveAttribute(
      "href",
      `mailto:${SUPPORT_EMAIL}`,
    )
    expect(section.getByText(/within one month/)).toBeInTheDocument()
    expect(section.queryByRole("button")).not.toBeInTheDocument()
  })

  it("links to the privacy notice from the Your data section", () => {
    render(<ProfilePage />)

    const heading = screen.getByRole("heading", { level: 2, name: "Your data" })
    expect(
      within(heading.closest("section")!).getByRole("link", { name: "privacy notice" }),
    ).toHaveAttribute("href", "/privacy")
  })
})

describe("Profile route loader", () => {
  it("prefetches profile when session user exists", async () => {
    const mockEnsure = vi.fn().mockResolvedValue({ user: { id: "u-1" } })
    const mockPrefetch = vi.fn().mockResolvedValue(undefined)
    const context = {
      queryClient: {
        ensureQueryData: mockEnsure,
        prefetchQuery: mockPrefetch,
      },
    }

    const loader = (Route as unknown as { options: { loader: (args: unknown) => Promise<void> } })
      .options.loader
    await loader({ context })

    expect(mockEnsure).toHaveBeenCalledOnce()
    expect(mockPrefetch).toHaveBeenCalledOnce()
  })

  it("does not reject the loader when profile prefetch fails", async () => {
    const mockEnsure = vi.fn().mockResolvedValue({ user: { id: "u-1" } })
    const mockPrefetch = vi.fn().mockRejectedValue(new Error("Network failed"))
    const context = {
      queryClient: {
        ensureQueryData: mockEnsure,
        prefetchQuery: mockPrefetch,
      },
    }

    const loader = (Route as unknown as { options: { loader: (args: unknown) => Promise<void> } })
      .options.loader
    await expect(loader({ context })).resolves.toBeUndefined()
  })
})
