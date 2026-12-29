import type { ComponentType, ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import type * as ReactRouter from "@tanstack/react-router"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HTTPError } from "ky"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "@/lib/api-client"
import { Route } from "@/routes/_ProtectedPages/overview"
import { makeFeedKvintet, makeKvintetDetails } from "@/test/fixtures"
import { stubMatchMedia } from "@/test/matchMedia"

import type { KvintetDetails } from "@/features/kvintet/api/kvintetApi"
import type { FeedKvintet } from "@/features/kvintet/api/kvintetFeedQueryOptions"

vi.mock("@blobatar/react/gaze", () => ({ useGaze: () => ({ ref: vi.fn() }) }))

vi.mock("@/features/auth/hooks/useSession", () => ({
  useSession: () => ({ user: { id: "u1", name: "Jana Nováková", username: "jana" } }),
}))

vi.mock("@/lib/api-client", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}))

const navigateMock = vi.fn()
vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof ReactRouter>()
  return {
    ...actual,
    useNavigate: () => navigateMock,
    Link: ({ children, to }: { children?: ReactNode; to: string }) => <a href={to}>{children}</a>,
    Navigate: ({ to }: { to: string }) => <p data-testid="navigate">{to}</p>,
  }
})

const apiError = (status: number, code: string) =>
  Object.assign(
    new HTTPError(new Response(null, { status }), new Request("http://api.test"), {} as never),
    {
      data: { code },
    },
  )

const createResponseMock = (data: unknown, status = 200) => {
  const textStr = data !== null && data !== undefined ? JSON.stringify(data) : ""
  return {
    status,
    text: () => Promise.resolve(textStr),
    json: () => Promise.resolve(data),
  }
}

const createErrorResponseMock = (error: Error) => {
  return {
    status: (error as { response?: { status: number } }).response?.status ?? 500,
    text: () => Promise.reject(error),
    json: () => Promise.reject(error),
  }
}

const defaultProfile = {
  userId: "u1",
  position: "Software Engineer",
  roles: ["backend-developer"],
  expectations: [],
  meetingFrequency: null,
  weekdays: true,
  weekends: false,
  mornings: false,
  afternoons: true,
  evenings: false,
  cityId: null,
  cityName: null,
  radiusKm: null,
  note: null,
  onboardingCompletedAt: "2026-10-20T10:00:00Z" as string | null,
  teaches: [],
  learns: [],
  interests: [],
}

const renderWithClient = (ui: ReactNode, client?: QueryClient) => {
  const queryClient =
    client ??
    new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })
  return {
    ...render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>),
    queryClient,
  }
}

const OverviewPage = Route.options.component as ComponentType

describe("OverviewPage - which Home state is shown", () => {
  let profileData: typeof defaultProfile | null
  let myKvintetData: KvintetDetails | null
  let feedData: { items: FeedKvintet[]; fallback: boolean }
  let unreadCount: number
  let messagesData: {
    id: number
    kind: "USER" | "SYSTEM"
    pollId: null
    placeId: null
    authorId: string | null
    authorName: string | null
    authorUsername: string | null
    body: string
    createdAt: string
  }[]

  beforeEach(() => {
    vi.clearAllMocks()
    stubMatchMedia(true)
    // jsdom has no layout: give the cover a size so it draws its seats.
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      width: 320,
      height: 224,
    } as DOMRect)
    profileData = { ...defaultProfile }
    myKvintetData = null
    feedData = { items: [], fallback: false }
    messagesData = []
    unreadCount = 0

    vi.mocked(api.get).mockImplementation((path: unknown) => {
      const p = String(path)
      if (p.includes("me/profile")) {
        if (!profileData) return createResponseMock(null, 204) as never
        return createResponseMock(profileData, 200) as never
      }
      if (p.includes("kvintets/mine/messages/unread")) {
        return createResponseMock({ active: true, count: unreadCount }, 200) as never
      }
      if (p.includes("kvintets/mine/messages")) {
        return createResponseMock(messagesData, 200) as never
      }
      if (p.includes("kvintets/mine")) {
        if (!myKvintetData) return createResponseMock(null, 204) as never
        return createResponseMock(myKvintetData, 200) as never
      }
      if (p.includes("kvintets/feed")) {
        return createResponseMock(feedData, 200) as never
      }
      return createResponseMock({}, 200) as never
    })

    vi.mocked(api.post).mockImplementation((path: unknown, options?: unknown) => {
      const p = String(path)
      if (p.includes("kvintets/mine/messages")) {
        const body = (options as { json?: { body: string } })?.json?.body ?? ""
        return createResponseMock({
          id: 100,
          kind: "USER",
          pollId: null,
          placeId: null,
          authorId: "u1",
          authorName: "Jana",
          authorUsername: "jana",
          body,
          createdAt: new Date().toISOString(),
        }) as never
      }
      if (p.includes("kvintets/mine/vote")) {
        return createResponseMock({
          ...myKvintetData,
          voteStatus: {
            isOpen: true,
            minMembers: 3,
            canVote: false,
            userHasVoted: true,
            votedCount: (myKvintetData?.voteStatus.votedCount ?? 0) + 1,
            totalCount: myKvintetData?.voteStatus.totalCount ?? 4,
          },
          beginsSeen: true,
        }) as never
      }
      return createResponseMock({}) as never
    })

    vi.mocked(api.delete).mockImplementation(() => {
      myKvintetData = null
      return createResponseMock({ success: true }) as never
    })
  })

  afterEach(() => vi.unstubAllGlobals())

  const callsTo = (path: string) =>
    vi.mocked(api.get).mock.calls.filter(([url]) => (url as string).includes(path)).length
  const profileCalls = () => callsTo("me/profile")
  const kvintetCalls = () => callsTo("kvintets/mine")

  const firstHeadingIsTheOnlyH1 = () => {
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1)
    expect(screen.getAllByRole("heading")[0]).toHaveProperty("tagName", "H1")
  }

  describe("profile not finished", () => {
    it("shows the finish-your-profile hero, linking to onboarding, under the greeting", async () => {
      profileData = { ...defaultProfile, onboardingCompletedAt: null }

      renderWithClient(<OverviewPage />)

      expect(await screen.findByRole("link", { name: "Finish profile" })).toHaveAttribute(
        "href",
        "/onboarding",
      )
      expect(screen.getByText("Almost there!")).toBeInTheDocument()
      firstHeadingIsTheOnlyH1()
    })
  })

  describe("no kvintet", () => {
    it("shows the best match as the hero", async () => {
      feedData = { items: [makeFeedKvintet({ title: "AI at work" })], fallback: false }

      renderWithClient(<OverviewPage />)

      expect(await screen.findByRole("region", { name: "AI at work" })).toBeInTheDocument()
      firstHeadingIsTheOnlyH1()
    })

    it("does not ask for the feed before the profile is finished", async () => {
      profileData = { ...defaultProfile, onboardingCompletedAt: null }

      renderWithClient(<OverviewPage />)
      await screen.findByRole("link", { name: "Finish profile" })

      expect(callsTo("kvintets/feed")).toBe(0)
    })
  })

  describe("a kvintet that forms", () => {
    it("shows the forming hero with a way to the kvintet page", async () => {
      myKvintetData = makeKvintetDetails()

      renderWithClient(<OverviewPage />)

      expect(await screen.findByText("YOUR KVINTET · FORMING")).toBeInTheDocument()
      expect(screen.getByRole("link", { name: "Open your kvintet" })).toHaveAttribute(
        "href",
        "/kvintet",
      )
      firstHeadingIsTheOnlyH1()
    })
  })

  describe("an active kvintet", () => {
    const active = () =>
      makeKvintetDetails({
        status: "ACTIVE",
        activatedAt: "2026-10-22T12:00:00Z",
        voteStatus: {
          isOpen: false,
          minMembers: 3,
          canVote: false,
          userHasVoted: true,
          votedCount: 4,
          totalCount: 4,
        },
      })

    it("shows the active hero with the latest member message and the unread count", async () => {
      myKvintetData = active()
      unreadCount = 2
      messagesData = [
        {
          id: 1,
          kind: "USER",
          pollId: null,
          placeId: null,
          authorId: "u2",
          authorName: "Eva",
          authorUsername: "eva",
          body: "Thursday evening works for me.",
          createdAt: "2026-11-30T10:00:00Z",
        },
        {
          id: 2,
          kind: "SYSTEM",
          pollId: null,
          placeId: null,
          authorId: null,
          authorName: null,
          authorUsername: null,
          body: "kvintet_started",
          createdAt: "2026-11-30T11:00:00Z",
        },
      ]

      renderWithClient(<OverviewPage />)

      expect(await screen.findByText("YOUR KVINTET · ACTIVE")).toBeInTheDocument()
      expect(await screen.findByText(/Eva: “Thursday evening works for me\.”/)).toBeInTheDocument()
      expect(await screen.findByRole("link", { name: "Open chat (2 new)" })).toBeInTheDocument()
      expect(screen.queryByText("kvintet_started")).not.toBeInTheDocument()
      firstHeadingIsTheOnlyH1()
    })

    it("sends a member who has not seen 'Kvintet begins' there first", async () => {
      myKvintetData = { ...active(), beginsSeen: false }

      renderWithClient(<OverviewPage />)

      expect(await screen.findByTestId("navigate")).toHaveTextContent("/kvintet/begins")
      expect(screen.queryByText("YOUR KVINTET · ACTIVE")).not.toBeInTheDocument()
    })
  })

  describe("loading and errors", () => {
    it("shows the greeting and a placeholder while Home loads", () => {
      vi.mocked(api.get).mockReturnValue(new Promise(() => undefined) as never)

      const { container } = renderWithClient(<OverviewPage />)

      expect(screen.getByRole("heading", { name: "Hi, Jana" })).toBeInTheDocument()
      expect(screen.getByRole("status")).toHaveTextContent("Getting your home ready…")
      expect(container.querySelector(".animate-pulse")).toBeInTheDocument()
    })

    it("shows an alert with a retry when the profile cannot be loaded, and loads it again", async () => {
      vi.mocked(api.get).mockImplementation((path: unknown) =>
        String(path).includes("me/profile")
          ? (createErrorResponseMock(apiError(500, "internal_server_error")) as never)
          : (createResponseMock({}) as never),
      )

      renderWithClient(<OverviewPage />)

      expect(await screen.findByRole("alert")).toHaveTextContent("We couldn't load your home page")
      expect(screen.getByRole("heading", { name: "Hi, Jana" })).toBeInTheDocument()
      const profileBefore = profileCalls()

      await userEvent.click(screen.getByRole("button", { name: "Try again" }))

      await waitFor(() => expect(profileCalls()).toBeGreaterThan(profileBefore))
      // The API answers 403 for a kvintet until the profile is finished, so it is not asked.
      expect(kvintetCalls()).toBe(0)
    })

    it("when only the kvintet failed, retrying asks for the kvintet and not the profile", async () => {
      vi.mocked(api.get).mockImplementation((path: unknown) => {
        const p = String(path)
        if (p.includes("me/profile")) return createResponseMock(profileData, 200) as never
        if (p.includes("kvintets/mine")) {
          return createErrorResponseMock(apiError(500, "internal_server_error")) as never
        }
        return createResponseMock({}) as never
      })

      renderWithClient(<OverviewPage />)

      expect(await screen.findByRole("alert")).toBeInTheDocument()
      const profileBefore = profileCalls()
      const kvintetBefore = kvintetCalls()

      await userEvent.click(screen.getByRole("button", { name: "Try again" }))

      await waitFor(() => expect(kvintetCalls()).toBeGreaterThan(kvintetBefore))
      expect(profileCalls()).toBe(profileBefore)
    })
  })
})
