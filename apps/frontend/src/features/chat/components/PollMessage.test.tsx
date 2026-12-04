import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { formatPollOption } from "@/lib/date"

import type { Poll } from "@/features/chat/api/pollApi"

import { PollMessage } from "./PollMessage"

type Json = { json: { optionIds?: number[]; optionId?: number } }
const apiGet = vi.fn<(path: string) => Promise<Poll>>()
const apiPut = vi.fn<(path: string, options: Json) => Promise<Poll>>()
const apiPost = vi.fn<(path: string, options: Json) => Promise<Poll>>()

vi.mock("@/lib/api-client", () => ({
  api: {
    get: (path: string) => ({ json: () => apiGet(path) }),
    put: (path: string, options: Json) => ({ json: () => apiPut(path, options) }),
    post: (path: string, options: Json) => ({ json: () => apiPost(path, options) }),
  },
}))

const poll = (overrides: Partial<Poll> = {}): Poll => ({
  id: 7,
  status: "OPEN",
  createdBy: "u2",
  canClose: false,
  anyoneCanCloseAt: "2026-10-27T10:00:00.000Z",
  chosenStartsAt: null,
  memberCount: 5,
  votedCount: 2,
  options: [
    { id: 1, startsAt: "2026-10-29T16:00:00.000Z", voterIds: ["u2", "u3"], mine: false },
    { id: 2, startsAt: "2026-10-30T15:30:00.000Z", voterIds: ["u3"], mine: false },
  ],
  ...overrides,
})

const members = ["u1", "u2", "u3"].map((userId) => ({
  userId,
  seed: `seed-${userId}`,
  name: `Name ${userId}`,
}))

const renderPoll = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <PollMessage
        pollId={7}
        kvintetId="k1"
        currentUserId="u1"
        members={members}
      />
    </QueryClientProvider>,
  )

describe("PollMessage", () => {
  beforeEach(() => {
    apiGet.mockReset()
    apiPut.mockReset()
    apiPost.mockReset()
  })

  it("open: shows the options with counts and the progress, nothing ticked", async () => {
    apiGet.mockResolvedValue(poll())

    renderPoll()

    expect(await screen.findByText("When shall we meet?")).toBeInTheDocument()
    expect(screen.getByText("2 of 5 voted")).toBeInTheDocument()
    const boxes = screen.getAllByRole("checkbox")
    expect(boxes).toHaveLength(2)
    expect(boxes[0]).not.toBeChecked()
    expect(screen.getByText("2 votes")).toBeInTheDocument()
    expect(screen.getByText("1 vote")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Confirm/ })).not.toBeInTheDocument()
  })

  // Issue #243: waiting members are told when the poll opens to them.
  it("tells a member who cannot close yet from when anyone can", async () => {
    apiGet.mockResolvedValue(poll())

    renderPoll()

    expect(
      await screen.findByText(
        `From ${formatPollOption("2026-10-27T10:00:00.000Z")} anyone can confirm.`,
      ),
    ).toBeInTheDocument()
  })

  it.each([
    ["someone who may close", { canClose: true }],
    ["a closed poll", { status: "CLOSED" as const }],
  ])("says nothing about waiting to %s", async (_who, overrides) => {
    apiGet.mockResolvedValue(poll(overrides))

    renderPoll()

    await screen.findByText("When shall we meet?")
    expect(screen.queryByText(/anyone can confirm/)).not.toBeInTheDocument()
  })

  it("voted: ticking sends all the caller's ticks and shows it at once", async () => {
    const user = userEvent.setup()
    apiGet.mockResolvedValue(
      poll({
        options: [
          { id: 1, startsAt: "2026-10-29T16:00:00.000Z", voterIds: ["u1"], mine: true },
          { id: 2, startsAt: "2026-10-30T15:30:00.000Z", voterIds: [], mine: false },
        ],
      }),
    )
    apiPut.mockReturnValue(new Promise(() => undefined))
    renderPoll()

    const boxes = await screen.findAllByRole("checkbox")
    expect(boxes[0]).toBeChecked()
    await user.click(boxes[1]!)

    expect(apiPut).toHaveBeenCalledWith("kvintets/mine/polls/7/votes", {
      json: { optionIds: [1, 2] },
    })
    await waitFor(() => expect(screen.getAllByRole("checkbox")[1]).toBeChecked())
  })

  it("rolls the tick back and shows the error when the vote fails", async () => {
    const user = userEvent.setup()
    apiGet.mockResolvedValue(poll())
    apiPut.mockRejectedValue(new Error("boom"))
    renderPoll()

    await user.click((await screen.findAllByRole("checkbox"))[0]!)

    expect(await screen.findByRole("alert")).toHaveTextContent("An unexpected error occurred.")
    expect(screen.getAllByRole("checkbox")[0]).not.toBeChecked()
  })

  it("lets whoever can close it confirm the leading date", async () => {
    const user = userEvent.setup()
    apiGet.mockResolvedValue(poll({ canClose: true }))
    apiPost.mockResolvedValue(
      poll({ status: "CLOSED", chosenStartsAt: "2026-10-29T16:00:00.000Z" }),
    )
    renderPoll()

    await user.click(await screen.findByRole("button", { name: /Confirm/ }))

    expect(apiPost).toHaveBeenCalledWith("kvintets/mine/polls/7/close", { json: { optionId: 1 } })
    expect(await screen.findByText(/Chosen:/)).toBeInTheDocument()
  })

  it("closed: boxes are disabled and the chosen date is written out", async () => {
    apiGet.mockResolvedValue(poll({ status: "CLOSED", chosenStartsAt: "2026-10-29T16:00:00.000Z" }))

    renderPoll()

    expect(await screen.findByText(/Chosen:/)).toBeInTheDocument()
    for (const box of screen.getAllByRole("checkbox")) expect(box).toBeDisabled()
    expect(screen.queryByRole("button", { name: /Confirm/ })).not.toBeInTheDocument()
  })

  const tiedPoll = (overrides: Partial<Poll> = {}) =>
    poll({
      votedCount: 5,
      options: [
        { id: 1, startsAt: "2026-10-29T16:00:00.000Z", voterIds: ["u2", "u3"], mine: false },
        { id: 2, startsAt: "2026-10-30T15:30:00.000Z", voterIds: ["u1", "u3"], mine: false },
        { id: 3, startsAt: "2026-10-31T10:00:00.000Z", voterIds: ["u3"], mine: false },
      ],
      ...overrides,
    })

  it("tie: the closer gets one confirm button per tied date and the picked one is sent", async () => {
    const user = userEvent.setup()
    apiGet.mockResolvedValue(tiedPoll({ canClose: true }))
    apiPost.mockResolvedValue(
      tiedPoll({ status: "CLOSED", chosenStartsAt: "2026-10-30T15:30:00.000Z" }),
    )
    renderPoll()

    expect(await screen.findAllByText("Tied")).toHaveLength(2)
    expect(screen.getAllByRole("button", { name: /Confirm/ })).toHaveLength(2)
    await user.click(screen.getAllByRole("button", { name: /Confirm/ })[1]!)

    expect(apiPost).toHaveBeenCalledWith("kvintets/mine/polls/7/close", {
      json: { optionId: 2 },
    })
  })

  it("tie: a member who cannot close sees who will choose and no confirm button", async () => {
    apiGet.mockResolvedValue(tiedPoll())
    renderPoll()

    expect(await screen.findByText(/Name u2 started this poll/)).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Confirm/ })).not.toBeInTheDocument()
  })
})
