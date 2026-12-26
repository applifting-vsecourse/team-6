import type { ComponentType, ReactNode } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import type * as ReactRouter from "@tanstack/react-router"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { HTTPError } from "ky"
import { toast } from "sonner"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "@/lib/api-client"
import { Route } from "@/routes/_ProtectedPages/kvintet.index"
import { stubMatchMedia } from "@/test/matchMedia"

import type { KvintetDetails } from "@/features/kvintet/api/kvintetApi"
import type { FeedKvintet } from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { kvintetKeys } from "@/features/kvintet/api/kvintetKeys"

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

const KvintetPage = Route.options.component as ComponentType

const TITLE = "AI at work – what really works"
const findPage = () => screen.findByRole("heading", { level: 1, name: TITLE })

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

describe("KvintetPage - forming and active kvintet, voting, leaving, chat", () => {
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
    // Desktop unless a test says otherwise.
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

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  describe("State 3: Forming Kvintet", () => {
    const formingKvintet: KvintetDetails = {
      id: "k-forming",
      title: "AI at work – what really works",
      description: "Prompts that actually help with everyday work.",
      cover: "software-development",
      status: "FORMING",
      createdAt: "2026-10-25T10:00:00Z",
      activatedAt: null,
      commonPreferences: null,
      capacity: 5,
      openSeatsCount: 1,
      members: [
        {
          userId: "u1",
          name: "Jana",
          username: "jana",
          role: "Developer",
          teachTags: ["react"],
          learnTags: ["python"],
          interestTags: [],
          hasVoted: false,
          isCurrentUser: true,
        },
        {
          userId: "u2",
          name: "Petr",
          username: "petr",
          role: "Designer",
          teachTags: [],
          learnTags: [],
          interestTags: [],
          hasVoted: true,
          isCurrentUser: false,
        },
        {
          userId: "u3",
          name: "Karel",
          username: "karel",
          role: "PM",
          teachTags: [],
          learnTags: [],
          interestTags: [],
          hasVoted: true,
          isCurrentUser: false,
        },
        {
          userId: "u4",
          name: "Eva",
          username: "eva",
          role: "Marketing",
          teachTags: [],
          learnTags: [],
          interestTags: [],
          hasVoted: true,
          isCurrentUser: false,
        },
      ],
      voteStatus: {
        isOpen: true,
        minMembers: 3,
        canVote: true,
        userHasVoted: false,
        votedCount: 3,
        totalCount: 4,
      },
      beginsSeen: true,
    }

    it("shows members, vote state ('3 OF 4 WANT TO START') and Vote button when user can vote", async () => {
      myKvintetData = formingKvintet

      renderWithClient(<KvintetPage />)

      expect(await findPage()).toBeInTheDocument()
      expect(screen.getByText("Prompts that actually help with everyday work.")).toBeInTheDocument()
      expect(screen.getByText(/3 OF 4 WANT TO START/i)).toBeInTheDocument()

      const voteButton = screen.getByRole("button", { name: "Start now" })
      expect(voteButton).toBeInTheDocument()

      await userEvent.click(voteButton)
      expect(api.post).toHaveBeenCalledWith("kvintets/mine/vote")
    })

    it("shows when everyone can meet and what each member teaches and wants to learn", async () => {
      myKvintetData = {
        ...formingKvintet,
        commonPreferences: {
          city: null,
          meetingFrequency: "WEEKLY",
          weekdays: true,
          weekends: false,
          mornings: false,
          afternoons: false,
          evenings: true,
        },
      }

      renderWithClient(<KvintetPage />)
      await findPage()

      expect(screen.getByTestId("common-time-summary")).toHaveTextContent(
        "evenings · weekdays · every week",
      )
      expect(screen.getByRole("list", { name: "Teaches" })).toHaveTextContent(/react/i)
      expect(screen.getByRole("list", { name: "Wants to learn" })).toHaveTextContent(/python/i)
    })

    it("names only you on hover while the kvintet forms, never the others", async () => {
      myKvintetData = {
        ...formingKvintet,
        members: formingKvintet.members.map((m) => (m.isCurrentUser ? m : { ...m, name: null })),
      }

      const { container } = renderWithClient(<KvintetPage />)
      await findPage()

      const seats = container.querySelectorAll('[data-seat="member"]')
      expect(seats[1]?.querySelector("[tabindex]")).toBeNull()
      await userEvent.hover(seats[1]!.firstElementChild as HTMLElement)
      expect(screen.queryByRole("tooltip")).not.toBeInTheDocument()

      const own = seats[0]!.querySelector<HTMLElement>("[tabindex]")!
      await userEvent.hover(own)
      expect(await screen.findByRole("tooltip")).toHaveTextContent("Jana")
    })

    it("draws only you in colour, the others grey, and writes (you) once", async () => {
      myKvintetData = formingKvintet

      const { container } = renderWithClient(<KvintetPage />)
      await findPage()

      const ring = [...container.querySelectorAll('[data-seat="member"]')]
      const greyMembers = ring.filter((seat) => /ced4de/i.test(seat.innerHTML))
      expect(ring.length).toBeGreaterThan(1)
      expect(greyMembers).toHaveLength(ring.length - 1)
      expect(screen.getByText(/\(you\)/)).toBeInTheDocument()
      expect(screen.queryByText(/\(\(you\)\)/)).not.toBeInTheDocument()
    })

    it("shows waiting variant when there are fewer than 3 members", async () => {
      myKvintetData = {
        ...formingKvintet,
        members: formingKvintet.members.slice(0, 2),
        commonPreferences: {
          city: null,
          meetingFrequency: "WEEKLY",
          weekdays: true,
          weekends: false,
          mornings: false,
          afternoons: false,
          evenings: true,
        },
        voteStatus: {
          isOpen: false,
          minMembers: 3,
          canVote: false,
          userHasVoted: false,
          votedCount: 0,
          totalCount: 2,
        },
        beginsSeen: true,
      }

      renderWithClient(<KvintetPage />)

      expect(
        await screen.findByRole("heading", { name: "Waiting for more people" }),
      ).toBeInTheDocument()
      expect(
        screen.getByText("At three you can vote to start. You'll see it here."),
      ).toBeInTheDocument()
      expect(screen.getByRole("progressbar", { name: "Voting opens at 3 people" })).toHaveAttribute(
        "aria-valuenow",
        "2",
      )
      expect(screen.getByText("for the 2 of you so far")).toBeInTheDocument()
      expect(screen.queryByRole("button", { name: "Start now" })).not.toBeInTheDocument()
    })

    it("shows voted confirmation badge when user has already voted", async () => {
      myKvintetData = {
        ...formingKvintet,
        voteStatus: {
          ...formingKvintet.voteStatus,
          userHasVoted: true,
        },
        beginsSeen: true,
      }

      renderWithClient(<KvintetPage />)
      expect(await screen.findByText(/✓ Voted/i)).toBeInTheDocument()
      expect(screen.queryByRole("button", { name: "Start now" })).not.toBeInTheDocument()
    })

    it("asks about a fifth person when one seat is left", async () => {
      myKvintetData = formingKvintet

      renderWithClient(<KvintetPage />)

      expect(
        await screen.findByRole("heading", { name: "Start now or wait for a fifth?" }),
      ).toBeInTheDocument()
      expect(
        screen.getByText("Start with 4 now, or wait for one more. It starts when all 4 agree."),
      ).toBeInTheDocument()
      expect(
        screen.getByRole("progressbar", { name: "3 of 4 have voted to start" }),
      ).toHaveAttribute("aria-valuenow", "3")
    })

    it("splits the page into Overview and Members tabs on a phone (#146)", async () => {
      stubMatchMedia(false)
      myKvintetData = formingKvintet

      renderWithClient(<KvintetPage />)

      expect(await screen.findByRole("tab", { name: "Overview" })).toHaveAttribute(
        "aria-selected",
        "true",
      )
      expect(screen.getByRole("button", { name: "Start now" })).toBeInTheDocument()
      expect(screen.queryByRole("heading", { name: "Who's here" })).not.toBeInTheDocument()

      await userEvent.click(screen.getByRole("tab", { name: "Members (4)" }))

      expect(screen.getByRole("heading", { name: "Who's here" })).toBeInTheDocument()
      expect(screen.queryByRole("button", { name: "Start now" })).not.toBeInTheDocument()
      // Leaving stays reachable from both tabs.
      expect(screen.getByRole("button", { name: "Leave kvintet" })).toBeInTheDocument()
    })

    it("does not say the others carry on when you are the only member", async () => {
      myKvintetData = {
        ...formingKvintet,
        members: formingKvintet.members.slice(0, 1),
        voteStatus: {
          isOpen: false,
          minMembers: 3,
          canVote: false,
          userHasVoted: false,
          votedCount: 0,
          totalCount: 1,
        },
      }

      renderWithClient(<KvintetPage />)
      await findPage()

      expect(screen.queryByText("The others carry on without you.")).not.toBeInTheDocument()
    })

    it("leaves the kvintet, remembers its title for Home and goes there", async () => {
      myKvintetData = formingKvintet

      const { queryClient } = renderWithClient(<KvintetPage />)

      await userEvent.click(await screen.findByRole("button", { name: "Leave kvintet" }))
      const dialog = await screen.findByRole("dialog", { name: "Leave the kvintet?" })
      await userEvent.click(within(dialog).getByRole("button", { name: "Leave kvintet" }))

      await waitFor(() => {
        expect(api.delete).toHaveBeenCalledWith("kvintets/mine/membership")
      })
      await waitFor(() => expect(navigateMock).toHaveBeenCalledWith({ to: "/overview" }))
      expect(queryClient.getQueryData(kvintetKeys.left())).toBe("AI at work – what really works")
    })
  })

  describe("State 4: Active Kvintet", () => {
    const activeKvintet: KvintetDetails = {
      id: "k-active",
      title: "AI at work – what really works",
      description: "Prompts that actually help with everyday work.",
      cover: "software-development",
      status: "ACTIVE",
      createdAt: "2026-10-20T10:00:00Z",
      activatedAt: "2026-10-22T12:00:00Z",
      commonPreferences: null,
      capacity: 5,
      openSeatsCount: 0,
      members: [
        {
          userId: "u1",
          name: "Jana",
          username: "jana",
          role: "Developer",
          teachTags: [],
          learnTags: [],
          interestTags: [],
          hasVoted: true,
          isCurrentUser: true,
        },
        {
          userId: "u2",
          name: "Petr",
          username: "petr",
          role: "Designer",
          teachTags: [],
          learnTags: [],
          interestTags: [],
          hasVoted: true,
          isCurrentUser: false,
        },
      ],
      voteStatus: {
        isOpen: false,
        minMembers: 3,
        canVote: false,
        userHasVoted: true,
        votedCount: 5,
        totalCount: 5,
      },
      beginsSeen: true,
    }

    it("shows group blobatars and latest chat message with button opening chat directly", async () => {
      myKvintetData = activeKvintet
      messagesData = [
        {
          id: 1,
          kind: "USER",
          pollId: null,
          placeId: null,
          authorId: "u2",
          authorName: "Petr",
          authorUsername: "petr",
          body: "Looking forward to our first meeting!",
          createdAt: "2026-10-22T13:00:00Z",
        },
      ]

      renderWithClient(<KvintetPage />)

      expect(await findPage()).toBeInTheDocument()
      // Figma: the active header is the title alone.
      expect(screen.queryByText(/since October 22/)).not.toBeInTheDocument()
      expect(screen.getByText("Prompts that actually help with everyday work.")).toBeInTheDocument()
      expect(await screen.findByText("Looking forward to our first meeting!")).toBeInTheDocument()
      expect(screen.getAllByText("Petr").length).toBeGreaterThanOrEqual(1)
      expect(screen.getByText(/^Last message · /)).toBeInTheDocument()

      const chatLink = screen.getByRole("link", { name: "Open chat" })
      expect(chatLink).toHaveAttribute("href", "/kvintet/messages")
    })

    it('calls your own last message "You", as the chat does, not by your name', async () => {
      myKvintetData = activeKvintet
      messagesData = [
        {
          id: 1,
          kind: "USER",
          pollId: null,
          placeId: null,
          authorId: "u1",
          authorName: "Jana",
          authorUsername: "jana",
          body: "See you on Thursday!",
          createdAt: "2026-10-22T13:00:00Z",
        },
      ]

      renderWithClient(<KvintetPage />)

      await screen.findByText("See you on Thursday!")
      expect(screen.getByText("You")).toBeInTheDocument()
      expect(screen.queryByText("Jana")).not.toBeInTheDocument()
    })

    it("lists the members with what they teach, and when everyone can meet", async () => {
      myKvintetData = {
        ...activeKvintet,
        commonPreferences: {
          city: null,
          meetingFrequency: "WEEKLY",
          weekdays: true,
          weekends: false,
          mornings: false,
          afternoons: false,
          evenings: true,
        },
        members: activeKvintet.members.map((m) =>
          m.isCurrentUser ? { ...m, teachTags: ["react"], learnTags: ["python"] } : m,
        ),
      }

      renderWithClient(<KvintetPage />)

      expect(await screen.findByRole("heading", { name: "Members" })).toBeInTheDocument()
      expect(screen.getByTestId("common-time-summary")).toHaveTextContent(
        "evenings · weekdays · every week",
      )
      expect(screen.getByRole("list", { name: "Teaches" })).toHaveTextContent(/react/i)
      expect(screen.getByRole("list", { name: "Wants to learn" })).toHaveTextContent(/python/i)
    })

    it("names each member's blobatar on hover and shows their role under the name", async () => {
      myKvintetData = activeKvintet

      const { container } = renderWithClient(<KvintetPage />)
      await screen.findByRole("heading", { name: "Members" })

      expect(screen.getByText("Designer")).toBeInTheDocument()

      const seats = container.querySelectorAll('[data-seat="member"] > span')
      await userEvent.hover(seats[1] as HTMLElement)
      expect(await screen.findByRole("tooltip")).toHaveTextContent("Petr")
    })

    it("counts the unread messages on the button that opens the chat", async () => {
      myKvintetData = activeKvintet
      unreadCount = 2

      renderWithClient(<KvintetPage />)

      expect(await screen.findByRole("link", { name: "Open chat (2 new)" })).toHaveAttribute(
        "href",
        "/kvintet/messages",
      )
    })

    it("writes plain 'Open chat' when nothing is unread", async () => {
      myKvintetData = activeKvintet

      renderWithClient(<KvintetPage />)

      expect(await screen.findByRole("link", { name: "Open chat" })).toBeInTheDocument()
    })

    it("previews the latest message from a member, never a system line", async () => {
      myKvintetData = activeKvintet
      messagesData = [
        {
          id: 1,
          kind: "USER",
          pollId: null,
          placeId: null,
          authorId: "u2",
          authorName: "Petr",
          authorUsername: "petr",
          body: "Looking forward to our first meeting!",
          createdAt: "2026-10-22T13:00:00Z",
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
          createdAt: "2026-10-22T14:00:00Z",
        },
      ]

      renderWithClient(<KvintetPage />)

      expect(await screen.findByText("Looking forward to our first meeting!")).toBeInTheDocument()
      expect(screen.queryByText("kvintet_started")).not.toBeInTheDocument()
    })

    it("shows the plain chat hint when the chat holds only system lines", async () => {
      myKvintetData = activeKvintet
      messagesData = [
        {
          id: 1,
          kind: "SYSTEM",
          pollId: null,
          placeId: null,
          authorId: null,
          authorName: null,
          authorUsername: null,
          body: "kvintet_started",
          createdAt: "2026-10-22T14:00:00Z",
        },
      ]

      renderWithClient(<KvintetPage />)

      expect(await screen.findByText("Plan your next meeting together.")).toBeInTheDocument()
      expect(screen.queryByText("kvintet_started")).not.toBeInTheDocument()
    })

    it("previews a confirmed date without making up an author", async () => {
      myKvintetData = activeKvintet
      messagesData = [
        {
          id: 1,
          kind: "SYSTEM",
          pollId: null,
          placeId: null,
          authorId: null,
          authorName: null,
          authorUsername: null,
          body: "poll_closed:2026-12-09T17:00:00.000Z",
          createdAt: "2026-12-01T14:00:00Z",
        },
      ]

      renderWithClient(<KvintetPage />)

      expect(await screen.findByText(/^The group picked /)).toBeInTheDocument()
      expect(screen.queryByText("Deleted member")).not.toBeInTheDocument()
    })

    it("sends a member who has not seen the 'Kvintet begins' page there first", async () => {
      myKvintetData = { ...activeKvintet, beginsSeen: false }

      renderWithClient(<KvintetPage />)

      expect(await screen.findByTestId("navigate")).toHaveTextContent("/kvintet/begins")
      expect(screen.queryByRole("heading", { name: TITLE })).not.toBeInTheDocument()
    })

    it("sends icebreaker question to chat when clicking 'Send to chat'", async () => {
      myKvintetData = activeKvintet

      renderWithClient(<KvintetPage />)

      const sendBtn = await screen.findByRole("button", { name: "Send to chat" })
      await userEvent.click(sendBtn)

      expect(vi.mocked(api.post)).toHaveBeenCalled()
      const calls = vi.mocked(api.post).mock.calls
      const messageCall = calls.find(
        ([path]) => typeof path === "string" && path.includes("kvintets/mine/messages"),
      )
      expect(messageCall).toBeDefined()
      const options = messageCall?.[1] as { json?: { body?: string } } | undefined
      expect(options?.json?.body).toMatch(/What new thing did you learn at work this month\?/i)
      expect(toast.success).toHaveBeenCalledWith("Question sent to chat")
    })

    it("cycles through icebreaker questions when clicking 'Another question'", async () => {
      myKvintetData = activeKvintet

      renderWithClient(<KvintetPage />)

      expect(
        await screen.findByText(/What new thing did you learn at work this month\?/i),
      ).toBeInTheDocument()

      const anotherBtn = screen.getByRole("button", { name: "Another question" })
      await userEvent.click(anotherBtn)

      expect(
        screen.getByText(/What's a project or hobby you're currently excited about\?/i),
      ).toBeInTheDocument()
    })
  })

  describe("Who may see the page", () => {
    it("sends someone without a kvintet to Home", async () => {
      myKvintetData = null

      renderWithClient(<KvintetPage />)

      expect(await screen.findByTestId("navigate")).toHaveTextContent("/overview")
    })

    it("shows a placeholder while the kvintet loads", () => {
      renderWithClient(<KvintetPage />)

      expect(screen.getByRole("status")).toHaveTextContent("Getting your kvintet ready")
    })

    it("shows an alert with a retry button when the kvintet cannot be loaded", async () => {
      vi.mocked(api.get).mockImplementation((path: unknown) =>
        String(path).includes("kvintets/mine")
          ? (createErrorResponseMock(apiError(500, "internal")) as never)
          : (createResponseMock({}, 200) as never),
      )

      renderWithClient(<KvintetPage />)

      expect(await screen.findByRole("alert")).toBeInTheDocument()
      expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument()
      expect(screen.getByRole("link", { name: "Back to Home" })).toHaveAttribute(
        "href",
        "/overview",
      )
    })
  })
})
