import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "@/lib/api-client"

import { TrialInvites } from "./TrialInvites"

vi.mock("@/lib/api-client", () => ({ api: { get: vi.fn(), post: vi.fn() } }))

const DAY = 86_400_000
const invite = (id: string, expiresIn: number, signUps: number) => ({
  id,
  code: `code-${id}`,
  expiresAt: new Date(Date.now() + expiresIn).toISOString(),
  createdAt: new Date().toISOString(),
  signUps,
})

const list = (body: unknown) =>
  vi.mocked(api.get).mockReturnValue({ json: () => Promise.resolve(body) } as never)

const renderSection = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <TrialInvites />
    </QueryClientProvider>,
  )

describe("TrialInvites (#256)", () => {
  beforeEach(() => vi.clearAllMocks())

  it("lists links with their sign-ups, and offers to end only a working one", async () => {
    list([invite("a", 3 * DAY, 2), invite("b", -DAY, 1)])
    renderSection()

    expect(await screen.findByText(/signup\?invite=code-a/)).toBeInTheDocument()
    expect(screen.getByText(/2 sign-ups/)).toBeInTheDocument()
    expect(screen.getByText(/Expired/)).toBeInTheDocument()
    expect(screen.getAllByRole("button", { name: "End now" })).toHaveLength(1)

    vi.mocked(api.post).mockResolvedValue(new Response(null, { status: 204 }) as never)
    await userEvent.click(screen.getByRole("button", { name: "End now" }))
    expect(api.post).toHaveBeenCalledWith("admin/trial-invites/a/expire")
  })

  it("says what will appear when there are no links", async () => {
    list([])
    renderSection()

    expect(await screen.findByText(/No links yet/)).toBeInTheDocument()
  })

  it("asks for a day before creating a link", async () => {
    list([])
    renderSection()

    await userEvent.click(await screen.findByRole("button", { name: "Create link" }))

    expect(screen.getByText("Pick the last day the link works.")).toBeInTheDocument()
    expect(api.post).not.toHaveBeenCalled()
  })
})
