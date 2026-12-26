import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { KVINTET_STARTED, MEMBER_LEFT, type ChatMessage } from "@/features/chat/api/chatApi"

import { MessageItem } from "./MessageItem"

vi.mock("@blobatar/react/gaze", () => ({ useGaze: () => ({ ref: vi.fn() }) }))

const system = (body: string): ChatMessage => ({
  id: 1,
  kind: "SYSTEM",
  pollId: null,
  placeId: null,
  authorId: null,
  authorName: null,
  authorUsername: null,
  body,
  createdAt: "2026-10-22T16:00:00.000Z",
})

describe("MessageItem system line", () => {
  it("translates the code the backend posts when a kvintet starts", () => {
    render(
      <MessageItem
        message={system(KVINTET_STARTED)}
        isOwn={false}
      />,
    )

    expect(screen.getByText("The kvintet has started. Say hello!")).toBeInTheDocument()
    expect(screen.queryByText(KVINTET_STARTED)).not.toBeInTheDocument()
  })

  it.each([
    ["Jana", "Jana left the kvintet."],
    // They deleted their account, so nobody is named.
    [null, "A member left the kvintet."],
  ])("says who left (author %s)", (authorName, text) => {
    render(
      <MessageItem
        message={{ ...system(MEMBER_LEFT), authorName }}
        isOwn={false}
      />,
    )

    expect(screen.getByText(text)).toBeInTheDocument()
  })

  it("shows a code it does not know as it is", () => {
    render(
      <MessageItem
        message={system("something_new")}
        isOwn={false}
      />,
    )

    expect(screen.getByText("something_new")).toBeInTheDocument()
  })
})

describe("MessageItem poll lines", () => {
  it("translates the line written when a poll closes", () => {
    render(
      <MessageItem
        message={system("poll_closed:2026-10-29T16:00:00.000Z")}
        isOwn={false}
      />,
    )

    expect(screen.getByText(/The group picked/)).toBeInTheDocument()
    expect(screen.queryByText(/poll_closed/)).not.toBeInTheDocument()
  })
})
