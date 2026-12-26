import { describe, expect, it } from "vitest"

import i18n from "@/i18n"
import { formatPollOption } from "@/lib/date"

import type { ChatMessage } from "@/features/chat/api/chatApi"
import { lastMessagePreview } from "@/features/chat/lib/lastMessagePreview"

const message = (over: Partial<ChatMessage>): ChatMessage => ({
  id: 1,
  kind: "USER",
  pollId: null,
  placeId: null,
  authorId: "u2",
  authorName: "Eva",
  authorUsername: "eva",
  body: "Hello",
  createdAt: "2026-12-01T10:00:00.000Z",
  ...over,
})
const poll = message({ id: 2, kind: "POLL", pollId: 7, body: "" })
const confirmed = message({
  id: 3,
  kind: "SYSTEM",
  authorId: null,
  authorName: null,
  authorUsername: null,
  body: "poll_closed:2026-12-09T17:00:00.000Z",
})
const started = message({ id: 4, kind: "SYSTEM", body: "kvintet_started" })

// Issue #243: the "last message" box skipped polls and kept showing an older text.
describe("lastMessagePreview", () => {
  const preview = (messages: ChatMessage[]) => lastMessagePreview(messages, i18n.t)

  it("quotes the newest text message", () => {
    expect(preview([message({})])).toMatchObject({ body: "Hello", isSystem: false })
  })

  it("announces a newer poll under its author", () => {
    expect(preview([message({}), poll])).toMatchObject({
      authorName: "Eva",
      body: "New date poll",
      isSystem: false,
    })
  })

  it("announces a suggested meeting place", () => {
    const place = message({ id: 5, kind: "PLACE", placeId: 3, body: "" })
    expect(preview([message({}), place])).toMatchObject({ body: "Suggested a place to meet" })
  })

  it("announces the date the group picked, as nobody's words", () => {
    expect(preview([poll, confirmed])).toMatchObject({
      body: `The group picked ${formatPollOption("2026-12-09T17:00:00.000Z")}.`,
      isSystem: true,
    })
  })

  it("leaves the other system lines to the chat", () => {
    expect(preview([message({}), started])).toMatchObject({ body: "Hello" })
    expect(preview([started])).toBeUndefined()
    expect(preview([])).toBeUndefined()
  })
})
