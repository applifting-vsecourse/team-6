import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

import { requireOnboarded } from "@/app/requireOnboarded"
import { getErrorMessage } from "@/lib/errorMessage"

import { useSession } from "@/features/auth/hooks/useSession"
import { messagesQueryOptions } from "@/features/chat/api/chatApi"
import { useSendMessage } from "@/features/chat/hooks/useMessages"
import { useUnreadMessages } from "@/features/chat/hooks/useUnread"
import { KvintetPage } from "@/features/kvintet/components/KvintetPage"
import { useMyKvintet } from "@/features/kvintet/hooks/useMyKvintet"

// Figma KP1/KP2: your own kvintet has a page of its own; Home only points to it.
export const Route = createFileRoute("/_ProtectedPages/kvintet/")({
  beforeLoad: requireOnboarded,
  component: KvintetRoute,
})

function KvintetRoute() {
  const { t } = useTranslation()
  const { user } = useSession()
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
      // System lines ("kvintet_started", "Eva left") belong in the chat, not in this preview.
      lastMessage={messagesQuery.data?.messages.findLast((m) => m.kind === "USER")}
      unreadCount={unreadCount}
      isSendingIcebreaker={sendMessage.isPending}
      onSendIcebreaker={(question) =>
        sendMessage.mutate(question, {
          onSuccess: () => toast.success(t("overview.active.icebreaker.sentToast")),
          onError: (error) => toast.error(getErrorMessage(error)),
        })
      }
    />
  )
}
