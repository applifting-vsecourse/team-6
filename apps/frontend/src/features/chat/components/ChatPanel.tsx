import { Fragment, useRef, useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/errorMessage"

import { useMessages, useSendMessage } from "@/features/chat/hooks/useMessages"
import { useStickToBottom } from "@/features/chat/hooks/useStickToBottom"
import { useMarkMessagesRead } from "@/features/chat/hooks/useUnread"

import { CreatePollSheet } from "./CreatePollSheet"
import { DaySeparator } from "./DaySeparator"
import { MessageComposer } from "./MessageComposer"
import { MessageItem } from "./MessageItem"
import type { PollMember } from "./PollMessage"

type ChatPanelProps = {
  kvintetId: string
  currentUserId: string | undefined
  /** The kvintet's members, to draw who voted. */
  members: PollMember[]
  /** Draws the card of a PLACE message; it belongs to another feature. */
  renderPlace?: (placeId: number) => ReactNode
}

const dayOf = (iso: string) => new Date(iso).toDateString()

export function ChatPanel({ kvintetId, currentUserId, members, renderPlace }: ChatPanelProps) {
  const { t } = useTranslation()
  const chat = useMessages(kvintetId)
  const send = useSendMessage(kvintetId)
  const { messages } = chat
  const [isPollSheetOpen, setIsPollSheetOpen] = useState(false)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const scroll = useStickToBottom(scrollerRef, messages?.at(-1)?.id)
  useMarkMessagesRead(messages?.at(-1)?.id)

  const sendAndFollow = (body: string) => {
    // Mark the list as "at the bottom" first, so the refreshed list scrolls to our own message.
    scroll.scrollToBottom()
    return send.mutateAsync(body)
  }

  return (
    <div className="flex flex-col overflow-hidden max-md:min-h-0 max-md:flex-1 md:rounded-lg md:border md:border-border md:bg-card">
      <div className="relative max-md:flex max-md:min-h-0 max-md:flex-1 max-md:flex-col">
        {/* flex column: a short list sits at the bottom, next to the composer (mt-auto on the list). */}
        <div
          ref={scrollerRef}
          onScroll={scroll.onScroll}
          className="flex flex-col overflow-y-auto px-4 py-4 max-md:min-h-0 max-md:flex-1 md:h-[60dvh] md:min-h-80 md:px-7 md:py-6"
        >
          {chat.isLoading ? (
            <div
              className="flex flex-col gap-6"
              aria-busy="true"
            >
              <Skeleton className="h-16 w-2/3 rounded-lg" />
              <Skeleton className="ml-auto h-12 w-1/2 rounded-lg" />
              <Skeleton className="h-16 w-3/5 rounded-lg" />
            </div>
          ) : chat.isError ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <p className="text-body text-muted-foreground">{t("chat.error")}</p>
              <Button
                variant="outline"
                onClick={() => void chat.refetch()}
              >
                {t("chat.retry")}
              </Button>
            </div>
          ) : messages?.length === 0 ? (
            <p className="flex h-full items-center justify-center text-center text-body text-muted-foreground">
              {t("chat.empty")}
            </p>
          ) : (
            <>
              {chat.hasEarlier && (
                <div className="mb-6 flex flex-col items-center gap-2">
                  <Button
                    variant="ghost"
                    onClick={() => chat.loadEarlier()}
                    disabled={chat.isLoadingEarlier}
                  >
                    {t("chat.showEarlier")}
                  </Button>
                  {chat.loadEarlierError ? (
                    <p
                      role="alert"
                      className="text-sm text-destructive"
                    >
                      {getErrorMessage(chat.loadEarlierError)}
                    </p>
                  ) : null}
                </div>
              )}
              <ul className="mt-auto flex flex-col gap-3.5 md:gap-4.5">
                {messages?.map((message, index) => {
                  const previous = messages[index - 1]
                  return (
                    <Fragment key={message.id}>
                      {(!previous || dayOf(previous.createdAt) !== dayOf(message.createdAt)) && (
                        <DaySeparator date={message.createdAt} />
                      )}
                      <MessageItem
                        message={message}
                        isOwn={message.authorId !== null && message.authorId === currentUserId}
                        poll={{ kvintetId, currentUserId, members }}
                        renderPlace={renderPlace}
                      />
                    </Fragment>
                  )
                })}
              </ul>
            </>
          )}
        </div>
        {scroll.hasNew && (
          <Button
            variant="secondary"
            size="sm"
            className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-border"
            onClick={scroll.scrollToBottom}
          >
            {t("chat.newMessages")}
          </Button>
        )}
      </div>
      <MessageComposer
        onSend={sendAndFollow}
        isSending={send.isPending}
        error={send.error}
        onFindDate={() => setIsPollSheetOpen(true)}
      />
      <CreatePollSheet
        kvintetId={kvintetId}
        isOpen={isPollSheetOpen}
        onOpenChange={setIsPollSheetOpen}
      />
    </div>
  )
}
