import type { TFunction } from "i18next"

import { formatPollOption } from "@/lib/date"

import type { ChatMessage } from "@/features/chat/api/chatApi"
import { POLL_CLOSED_PREFIX } from "@/features/chat/api/pollApi"

const isPollClosed = (message: ChatMessage) =>
  message.kind === "SYSTEM" && message.body.startsWith(POLL_CLOSED_PREFIX)

/**
 * What the "last message" boxes outside the chat quote: the newest text, new poll, suggested
 * place or confirmed date. Other system lines ("kvintet_started") stay in the chat.
 */
export function lastMessagePreview(messages: ChatMessage[], t: TFunction) {
  const message = messages.findLast((m) => m.kind !== "SYSTEM" || isPollClosed(m))
  if (!message) return undefined

  const { authorId, authorName, authorUsername, createdAt } = message
  // A confirmed date is nobody's words: it has no author to name or draw.
  const isSystem = isPollClosed(message)
  const body = isSystem
    ? t("chat.system.pollClosed", {
        date: formatPollOption(message.body.slice(POLL_CLOSED_PREFIX.length)),
      })
    : message.kind === "POLL"
      ? t("chat.poll.preview")
      : message.kind === "PLACE"
        ? t("chat.place.preview")
        : message.body

  return { authorId, authorName, authorUsername, createdAt, body, isSystem }
}
