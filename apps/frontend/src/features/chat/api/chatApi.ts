import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"

import { chatKeys } from "./chatKeys"

// Mirror the backend: the latest page and the `before` page hold 50, a page after a cursor 100.
export const MESSAGE_PAGE_SIZE = 50
export const MESSAGE_POLL_LIMIT = 100
export const MESSAGE_MAX_LENGTH = 1000
/** Body of the SYSTEM line the backend posts when a kvintet starts: a code, translated here. */
export const KVINTET_STARTED = "kvintet_started"
/** The same when a member leaves; the line's author is who left. */
export const MEMBER_LEFT = "member_left"
const POLL_INTERVAL_MS = 5_000
const UNREAD_POLL_INTERVAL_MS = 10_000

export const messageSchema = z.object({
  id: z.number(),
  kind: z.enum(["USER", "SYSTEM", "POLL", "PLACE"]),
  // Set on POLL messages, whose body is empty; the poll itself is read through pollApi.
  pollId: z.number().nullable(),
  // The same for PLACE messages: a suggested meeting place, read by the `venue` feature.
  placeId: z.number().nullable(),
  // Null for authors who deleted their account and for SYSTEM lines, except MEMBER_LEFT.
  authorId: z.string().nullable(),
  authorName: z.string().nullable(),
  authorUsername: z.string().nullable(),
  body: z.string(),
  createdAt: z.string(),
})

export type ChatMessage = z.infer<typeof messageSchema>

const messagesSchema = z.array(messageSchema)

const fetchMessages = async (searchParams: Record<string, number> = {}) =>
  messagesSchema.parse(await api.get("kvintets/mine/messages", { searchParams }).json<unknown>())

export const fetchEarlierMessages = (before: number) => fetchMessages({ before })

export const sendMessage = async (body: string) =>
  messageSchema.parse(await api.post("kvintets/mine/messages", { json: { body } }).json<unknown>())

export type MessagesData = {
  /** Oldest to newest. */
  messages: ChatMessage[]
  /** Whether the first page was full, i.e. older messages may exist. */
  hasEarlier: boolean
}

/**
 * The first run loads the latest page; every later run (poll, focus, after a send) asks only for
 * what came after the newest message we hold and appends it, repeating until a page comes back
 * shorter than the limit so `after=0` style catch-ups never stop halfway.
 */
export const messagesQueryOptions = (kvintetId: string) =>
  queryOptions({
    queryKey: chatKeys.messages(kvintetId),
    queryFn: async ({ client, queryKey }): Promise<MessagesData> => {
      const previous = client.getQueryData<MessagesData>(queryKey)
      if (!previous) {
        const messages = await fetchMessages()
        return { messages, hasEarlier: messages.length >= MESSAGE_PAGE_SIZE }
      }

      const messages = [...previous.messages]
      for (;;) {
        const page = await fetchMessages({ after: messages.at(-1)?.id ?? 0 })
        messages.push(...page)
        if (page.length < MESSAGE_POLL_LIMIT) break
      }
      return { messages, hasEarlier: previous.hasEarlier }
    },
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
  })

const unreadSchema = z.object({
  // False while the kvintet is still forming: there is no chat to have unread messages in.
  active: z.boolean(),
  count: z.number(),
})

export type UnreadState = z.infer<typeof unreadSchema>

/** For the app header, which only needs the number and whether the chat exists yet. */
export const unreadQueryOptions = () =>
  queryOptions({
    queryKey: chatKeys.unread(),
    queryFn: async () =>
      unreadSchema.parse(await api.get("kvintets/mine/messages/unread").json<unknown>()),
    refetchInterval: UNREAD_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
  })

/** Tells the server the newest message the reader has seen. No response body (204). */
export const markMessagesRead = async (lastMessageId: number) => {
  await api.post("kvintets/mine/messages/read", { json: { lastMessageId } })
}
