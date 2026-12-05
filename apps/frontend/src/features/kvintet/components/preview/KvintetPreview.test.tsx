import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import type { KvintetPreview } from "@/features/kvintet/api/kvintetPreviewQueryOptions"
import { LivePreviewPanel } from "@/features/kvintet/components/preview/LivePreviewPanel"
import { OnboardingKvintetPreview } from "@/features/kvintet/components/preview/OnboardingKvintetPreview"
import { PreviewPill } from "@/features/kvintet/components/preview/PreviewPill"

// The grey blobatars use the gaze driver, which needs browser APIs jsdom lacks.
vi.mock("@blobatar/react/gaze", () => ({ useGaze: () => ({ ref: vi.fn() }) }))

const post = vi.hoisted(() => vi.fn())
vi.mock("@/lib/api-client", () => ({ api: { post } }))

const item = (index: number): KvintetPreview["items"][number] => ({
  id: `k${index}`,
  title: `Kvintet number ${index}`,
  cover: "data-ai",
  capacity: 5,
  memberCount: 2,
  meetingFrequency: null,
  commonAvailability: {
    weekdays: true,
    weekends: false,
    mornings: false,
    afternoons: false,
    evenings: true,
  },
})

const preview = (overrides: Partial<KvintetPreview> = {}): KvintetPreview => ({
  count: 12,
  fallback: false,
  items: [1, 2, 3, 4, 5].map(item),
  ...overrides,
})

const state = (data?: KvintetPreview, error: Error | null = null) => ({
  data,
  error,
  isError: error !== null,
  refetch: vi.fn(),
})

const panel = (props: Partial<React.ComponentProps<typeof LivePreviewPanel>> = {}) =>
  render(
    <LivePreviewPanel
      preview={state(preview())}
      isAboutInterests={false}
      {...props}
    />,
  )

describe("LivePreviewPanel", () => {
  it("shows the count and the best three, with nothing to click", () => {
    panel()

    expect(screen.getByRole("status")).toHaveTextContent("12 kvintets fit you so far")
    expect(screen.getAllByRole("listitem")).toHaveLength(3)
    expect(screen.getByText("Kvintet number 1")).toBeInTheDocument()
    expect(screen.getByText(/with every answer you give/)).toBeInTheDocument()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
    expect(screen.queryByRole("link")).not.toBeInTheDocument()
  })

  // Issue #243: "11 kvintets fit you" over a list of three said nothing about the other eight.
  it("says how many it does not list", () => {
    panel()

    expect(
      screen.getByText("And 9 more. You'll see them all after you finish onboarding."),
    ).toBeInTheDocument()
  })

  it("says nothing about more when it lists them all", () => {
    panel({ preview: state(preview({ count: 2, items: [item(1), item(2)] })) })

    expect(screen.queryByText(/more\./)).not.toBeInTheDocument()
  })

  it("speaks of interests where the question is about them", () => {
    panel({ isAboutInterests: true })

    expect(screen.getByRole("status")).toHaveTextContent("12 kvintets fit your interests so far")
    expect(screen.getByText(/with every interest you add/)).toBeInTheDocument()
  })

  it("claims no fit when nothing reaches the threshold and everything open is counted", () => {
    panel({ preview: state(preview({ fallback: true, count: 1, items: [item(1)] })) })

    expect(screen.getByRole("status")).toHaveTextContent("1 open kvintet so far")
    expect(screen.getByRole("status")).not.toHaveTextContent("fit")
  })

  it("says the person would be the first when nothing is open", () => {
    panel({ preview: state(preview({ count: 0, items: [] })) })

    expect(screen.getByRole("status")).toHaveTextContent("none yet – you'd be the first")
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument()
  })

  it("offers a retry when the preview cannot be loaded", async () => {
    const failed = state(undefined, new Error("boom"))
    panel({ preview: failed })

    expect(screen.getByRole("alert")).toBeInTheDocument()
    expect(screen.queryByText("boom")).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole("button", { name: "Try again" }))
    expect(failed.refetch).toHaveBeenCalled()
  })
})

describe("PreviewPill", () => {
  it("opens the best five in a sheet and returns to the step when it closes", async () => {
    render(<PreviewPill preview={state(preview())} />)
    expect(screen.getByRole("status")).toHaveTextContent("12 kvintets fit you so far")
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole("button", { name: "See them ›" }))

    const sheet = screen.getByRole("dialog", { name: "12 kvintets fit you so far" })
    expect(within(sheet).getAllByRole("listitem")).toHaveLength(5)
    expect(within(sheet).getByText(/with every answer you give/)).toBeInTheDocument()
    expect(
      within(sheet).getByText("And 7 more. You'll see them all after you finish onboarding."),
    ).toBeInTheDocument()

    await userEvent.click(within(sheet).getByRole("button", { name: "Close" }))
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument())
  })

  it("has nothing to see when nothing is open", () => {
    render(<PreviewPill preview={state(preview({ count: 0, items: [] }))} />)

    expect(screen.getByRole("status")).toHaveTextContent("none yet – you'd be the first")
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  it("never submits the form it sits in", async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())
    render(
      <form onSubmit={onSubmit}>
        <PreviewPill preview={state(preview())} />
      </form>,
    )

    await userEvent.click(screen.getByRole("button", { name: "See them ›" }))
    await userEvent.click(screen.getByRole("button", { name: "Close" }))

    expect(onSubmit).not.toHaveBeenCalled()
  })

  it("offers a retry that does not submit the form either", async () => {
    const failed = state(undefined, new Error("boom"))
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())
    render(
      <form onSubmit={onSubmit}>
        <PreviewPill preview={failed} />
      </form>,
    )

    await userEvent.click(screen.getByRole("button", { name: "Try again" }))

    expect(failed.refetch).toHaveBeenCalled()
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

describe("OnboardingKvintetPreview", () => {
  const renderPreview = (variant: "panel" | "pill") =>
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <OnboardingKvintetPreview
          variant={variant}
          answers={{ roles: ["copywriter"] }}
          isAboutInterests={false}
        />
      </QueryClientProvider>,
    )

  it("posts the answers and shows what comes back", async () => {
    post.mockReturnValue({ json: () => Promise.resolve(preview({ count: 4 })) })

    renderPreview("panel")

    expect(await screen.findByText("kvintets fit you so far")).toBeInTheDocument()
    expect(post).toHaveBeenCalledWith(
      "kvintets/preview",
      expect.objectContaining({ json: { roles: ["copywriter"] } }),
    )
  })

  it("tells a failure inside the pill", async () => {
    post.mockReturnValue({ json: () => Promise.reject(new Error("down")) })

    renderPreview("pill")

    expect(await screen.findByRole("button", { name: "Try again" })).toBeInTheDocument()
  })
})
