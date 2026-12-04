import { render } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { SiteHeader } from "@/app/SiteHeader"

const state = vi.hoisted(() => ({
  user: null as { id: string } | null,
  isMember: false,
  unreadCount: 0,
  isChatOpen: true,
  membershipEnabled: undefined as boolean | undefined,
  appHeaderProps: undefined as Record<string, unknown> | undefined,
  tabBarProps: undefined as Record<string, unknown> | undefined,
  isOnboarded: false,
  isProfileLoading: false,
}))

vi.mock("@/features/auth/hooks/useSession", () => ({ useSession: () => ({ user: state.user }) }))
vi.mock("@/features/kvintet/hooks/useKvintetMembership", () => ({
  useKvintetMembership: (isEnabled: boolean) => {
    state.membershipEnabled = isEnabled
    return { isMember: state.isMember }
  },
}))
vi.mock("@/features/chat/hooks/useUnread", () => ({
  useUnreadMessages: () => ({ unreadCount: state.unreadCount, isChatOpen: state.isChatOpen }),
}))
vi.mock("@/features/profile/hooks/useOnboardingState", () => ({
  useOnboardingState: () => ({ isOnboarded: state.isOnboarded, isLoading: state.isProfileLoading }),
}))
vi.mock("@/components/TabBar/BottomTabBar", () => ({
  BottomTabBar: (props: Record<string, unknown>) => {
    state.tabBarProps = props
    return null
  },
}))
vi.mock("@/features/auth/components/AppHeader", () => ({
  AppHeader: (props: Record<string, unknown>) => {
    state.appHeaderProps = props
    return null
  },
}))

describe("SiteHeader", () => {
  beforeEach(() => {
    Object.assign(state, {
      user: null,
      isMember: false,
      unreadCount: 0,
      isChatOpen: true,
      membershipEnabled: undefined,
      appHeaderProps: undefined,
      tabBarProps: undefined,
      isOnboarded: false,
      isProfileLoading: false,
    })
  })

  it("does not ask a signed-out visitor whether they are in a kvintet", () => {
    render(<SiteHeader />)

    expect(state.membershipEnabled).toBe(false)
    expect(state.appHeaderProps?.navDisabled).toBeUndefined()
  })

  it("keeps 'Kvintets' available for someone who is in no kvintet", () => {
    Object.assign(state, { user: { id: "u1" }, isOnboarded: true })

    render(<SiteHeader />)

    expect(state.membershipEnabled).toBe(true)
    expect(state.appHeaderProps?.navDisabled).toBeUndefined()
  })

  // Issue #243: the server answers 403 until onboarding is finished.
  it("does not ask about membership before onboarding is finished", () => {
    state.user = { id: "u1" }

    render(<SiteHeader />)

    expect(state.membershipEnabled).toBe(false)
  })

  it("marks 'Kvintets' unavailable for a member", () => {
    state.user = { id: "u1" }
    state.isMember = true

    render(<SiteHeader />)

    expect(state.appHeaderProps?.navDisabled).toEqual({
      "/kvintet/feed": "You're already in a kvintet, so you can't browse others.",
    })
  })

  it("gives an onboarded person the tab bar instead of the menu, with the unread count", () => {
    Object.assign(state, {
      user: { id: "u1" },
      isOnboarded: true,
      isMember: true,
      unreadCount: 2,
      isChatOpen: false,
    })

    render(<SiteHeader />)

    expect(state.appHeaderProps?.phoneNav).toBe("tabBar")
    expect(state.tabBarProps).toMatchObject({ isMember: true, unreadCount: 2, isChatOpen: false })
  })

  it.each([
    ["a signed-out visitor", {}, undefined],
    ["someone who has not finished onboarding", { user: { id: "u1" } }, undefined],
    ["the onboarding pages", { user: { id: "u1" }, isOnboarded: true }, { current: 1, total: 3 }],
  ])("keeps the menu and shows no bar for %s", (_who, given, onboardingStep) => {
    Object.assign(state, given)

    render(<SiteHeader onboardingStep={onboardingStep} />)

    expect(state.appHeaderProps?.phoneNav).toBe("menu")
    expect(state.tabBarProps).toBeUndefined()
  })

  it("shows neither while it does not know yet, so nothing flashes", () => {
    Object.assign(state, { user: { id: "u1" }, isProfileLoading: true })

    render(<SiteHeader />)

    expect(state.appHeaderProps?.phoneNav).toBe("pending")
    expect(state.tabBarProps).toBeUndefined()
  })
})
