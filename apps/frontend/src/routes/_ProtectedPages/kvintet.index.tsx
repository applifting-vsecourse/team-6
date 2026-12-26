import { useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

import { requireOnboarded } from "@/app/requireOnboarded"
import { getErrorMessage } from "@/lib/errorMessage"

import { useSession } from "@/features/auth/hooks/useSession"
import { messagesQueryOptions } from "@/features/chat/api/chatApi"
import { chatKeys } from "@/features/chat/api/chatKeys"
import { useSendMessage } from "@/features/chat/hooks/useMessages"
import { useUnreadMessages } from "@/features/chat/hooks/useUnread"
import { lastMessagePreview } from "@/features/chat/lib/lastMessagePreview"
import { KvintetPage } from "@/features/kvintet/components/KvintetPage"
import { useMyKvintet } from "@/features/kvintet/hooks/useMyKvintet"
import { WhereToMeet } from "@/features/venue/components/WhereToMeet"

// Figma KP1/KP2: your own kvintet has a page of its own; Home only points to it.
export const Route = createFileRoute("/_ProtectedPages/kvintet/")({
  beforeLoad: requireOnboarded,
  component: KvintetRoute,
})

function KvintetRoute() {
  const { t } = useTranslation()
  const { user } = useSession()
  const queryClient = useQueryClient()
  const kvintet = useMyKvintet().data
  const isActive = kvintet?.status === "ACTIVE"
  const messagesQuery = useQuery({
    ...messagesQueryOptions(kvintet?.id ?? ""),
    enabled: Boolean(isActive && kvintet?.id),
    refetchInterval: false,
  })
  // The same query as the header's badge, so asking again costs nothing.
  const { unreadCount } = useUnreadMessages(Boolean(isActive))
  const sendMessage = useSendMessage(kvintet?.id ?? "")

  return (
    <KvintetPage
      ownSeed={user?.username ?? user?.id ?? ""}
      currentUserId={user?.id}
      lastMessage={lastMessagePreview(messagesQuery.data?.messages ?? [], t)}
      unreadCount={unreadCount}
      isSendingIcebreaker={sendMessage.isPending}
      whereToMeet={
        kvintet ? (
          <WhereToMeet
            key={kvintet.id}
            kvintetId={kvintet.id}
            onSuggested={() =>
              void queryClient.invalidateQueries({ queryKey: chatKeys.messages(kvintet.id) })
            }
          />
        ) : null
      }
      onSendIcebreaker={(question) =>
        sendMessage.mutate(question, {
          onSuccess: () => toast.success(t("overview.active.icebreaker.sentToast")),
          onError: (error) => toast.error(getErrorMessage(error)),
        })
      }
    />
  )
}
