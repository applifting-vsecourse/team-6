import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import type { FeedKvintet } from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { KvintetDetailsDialog } from "@/features/kvintet/components/KvintetDetailsDialog"

// The grey blobatars use the gaze driver, which needs browser APIs jsdom lacks.
vi.mock("@blobatar/react/gaze", () => ({ useGaze: () => ({ ref: vi.fn() }) }))

const kvintet: FeedKvintet = {
  id: "k1",
  title: "Using AI at work",
  description: "We swap prompts that save time.",
  categories: ["software-development"],
  cover: "software-development",
  capacity: 5,
  memberCount: 2,
  meetingFrequency: "WEEKLY",
  commonAvailability: {
    weekdays: true,
    weekends: false,
    mornings: false,
    afternoons: false,
    evenings: true,
  },
  members: [
    {
      position: "backend-developer, data-analyst",
      teach: ["python"],
      learn: ["ux-design"],
      interests: [],
    },
    { position: null, teach: [], learn: [], interests: ["startups"] },
  ],
  reasons: [],
  matches: true,
}

const renderDialog = (onJoin = vi.fn(), isDisabled = false, isJoining = false) => {
  render(
    <KvintetDetailsDialog
      kvintet={kvintet}
      isJoining={isJoining}
      isDisabled={isDisabled}
      onJoin={onJoin}
    />,
  )
  return onJoin
}

describe("KvintetDetailsDialog", () => {
  const open = async () => {
    await userEvent.click(screen.getByRole("button", { name: /^View / }))
    return screen.findByRole("dialog", { name: "Using AI at work" })
  }

  it("shows the whole text, when and where, and who is in with each member's tags", async () => {
    renderDialog()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()

    const dialog = await open()

    expect(within(dialog).getByText("Software development")).toBeInTheDocument()
    expect(within(dialog).getByText("2 / 5 seats")).toBeInTheDocument()
    expect(within(dialog).getByText("We swap prompts that save time.")).toBeInTheDocument()
    expect(within(dialog).getByText("evenings · weekdays · every week")).toBeInTheDocument()
    // The role is the translated name, never the slug, and never a name of a person.
    expect(within(dialog).getByText("Backend Developer, Data Analyst")).toBeInTheDocument()
    expect(within(dialog).getByText("Member")).toBeInTheDocument()
    expect(within(dialog).getByText("Teaches")).toBeInTheDocument()
    expect(within(dialog).getByText("Wants to learn")).toBeInTheDocument()
    // Only the second member has an interest; the first one's empty category is left out.
    expect(within(dialog).getByText("Interests")).toBeInTheDocument()
    expect(within(dialog).getByText("Python")).toBeInTheDocument()
    expect(within(dialog).getByText("UX design")).toBeInTheDocument()
    expect(within(dialog).getByText("3 free seats")).toBeInTheDocument()
  })

  it("shows the full title and description even for one very long word", async () => {
    const long = "Supercalifragilisticexpialidocious".repeat(4)
    render(
      <KvintetDetailsDialog
        kvintet={{ ...kvintet, title: long, description: long.repeat(2) }}
        isJoining={false}
        isDisabled={false}
        onJoin={vi.fn()}
      />,
    )

    await userEvent.click(screen.getByRole("button", { name: /^View / }))
    const dialog = await screen.findByRole("dialog", { name: long })

    expect(within(dialog).getByText(long.repeat(2))).toHaveClass("wrap-anywhere")
    expect(within(dialog).getByRole("heading", { name: long })).toHaveClass("wrap-anywhere")
  })

  it("focuses the dialog itself on open, so it does not scroll down to the first control", async () => {
    renderDialog()

    const dialog = await open()

    expect(dialog).toHaveFocus()
  })

  it("keeps the sheet open when a drag starts in a scrolled body", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn((query: string) => ({
        matches: true,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    )
    renderDialog()
    const dialog = await open()
    const body = within(dialog).getByText("Who is in").closest("section")!.parentElement!
    // react-remove-scroll (inside Radix) reads changedTouches on every touch event.
    const touch = (clientY: number) => ({
      touches: [{ clientX: 0, clientY }],
      changedTouches: [{ clientX: 0, clientY }],
    })
    const dragDown = () => {
      fireEvent.touchStart(body, touch(100))
      fireEvent.touchMove(body, touch(400))
      fireEvent.touchEnd(body, { touches: [], changedTouches: [{ clientX: 0, clientY: 400 }] })
    }

    body.scrollTop = 50
    dragDown()
    expect(screen.getByRole("dialog")).toBeInTheDocument()

    body.scrollTop = 0
    dragDown()
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument())
    vi.unstubAllGlobals()
  })

  it("says in words that the members share no time yet", async () => {
    render(
      <KvintetDetailsDialog
        kvintet={{
          ...kvintet,
          meetingFrequency: null,
          commonAvailability: { ...kvintet.commonAvailability, weekdays: false, evenings: false },
        }}
        isJoining={false}
        isDisabled={false}
        onJoin={vi.fn()}
      />,
    )

    const dialog = await open()

    expect(within(dialog).getByText("No shared time yet")).toBeInTheDocument()
  })

  it("joins the kvintet from the dialog", async () => {
    const onJoin = renderDialog()
    await open()

    await userEvent.click(screen.getByRole("button", { name: "Join this kvintet" }))

    expect(onJoin).toHaveBeenCalledWith("k1")
  })

  it("closes with Close and with Escape", async () => {
    renderDialog()
    await open()
    await userEvent.click(screen.getByRole("button", { name: "Close" }))
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument())

    await open()
    await userEvent.keyboard("{Escape}")
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument())
  })

  it("disables Join while another join is in flight", async () => {
    renderDialog(vi.fn(), true)
    await open()

    expect(screen.getByRole("button", { name: "Join this kvintet" })).toBeDisabled()
  })

  it("disables Join while this kvintet is being joined, so a second tap cannot join twice", async () => {
    renderDialog(vi.fn(), false, true)
    await open()

    expect(screen.getByRole("button", { name: "Join this kvintet" })).toBeDisabled()
  })
})
