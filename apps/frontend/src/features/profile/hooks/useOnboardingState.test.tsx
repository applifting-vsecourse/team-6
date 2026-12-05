import type { ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderHook, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { useOnboardingState } from "@/features/profile/hooks/useOnboardingState"

const fetchProfile = vi.fn<() => Promise<{ onboardingCompletedAt: string | null } | null>>()

vi.mock("@/features/profile/api/profileApi", () => ({
  profileQueryOptions: (userId?: string) => ({
    queryKey: ["profile", userId],
    queryFn: fetchProfile,
  }),
}))

const render = (userId: string | undefined) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return renderHook(() => useOnboardingState(userId), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  })
}

describe("useOnboardingState", () => {
  beforeEach(() => vi.clearAllMocks())

  it("is loading until the profile arrives, then says whether onboarding is done", async () => {
    fetchProfile.mockResolvedValue({ onboardingCompletedAt: "2026-12-01T10:00:00.000Z" })
    const { result } = render("u1")
    expect(result.current).toEqual({ isOnboarded: false, isLoading: true, isError: false })

    await waitFor(() =>
      expect(result.current).toEqual({ isOnboarded: true, isLoading: false, isError: false }),
    )
  })

  it("is not onboarded without a profile", async () => {
    fetchProfile.mockResolvedValue(null)
    const { result } = render("u1")

    await waitFor(() =>
      expect(result.current).toEqual({ isOnboarded: false, isLoading: false, isError: false }),
    )
  })

  // The header then keeps the hamburger, so sign out stays within reach.
  it("stops loading and is not onboarded when the profile fails to load", async () => {
    fetchProfile.mockRejectedValue(new Error("offline"))
    const { result } = render("u1")

    await waitFor(() =>
      expect(result.current).toEqual({ isOnboarded: false, isLoading: false, isError: true }),
    )
    expect(fetchProfile).toHaveBeenCalled()
  })

  it("asks nothing about nobody", () => {
    const { result } = render(undefined)

    expect(result.current).toEqual({ isOnboarded: false, isLoading: false, isError: false })
    expect(fetchProfile).not.toHaveBeenCalled()
  })
})
