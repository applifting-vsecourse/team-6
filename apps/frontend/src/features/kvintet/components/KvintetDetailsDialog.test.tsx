import { render, screen, waitFor, within } from "@testing-library/react"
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

  it("shows the whole text, when and where, and who is in with what each teaches and wants to learn", async () => {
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
