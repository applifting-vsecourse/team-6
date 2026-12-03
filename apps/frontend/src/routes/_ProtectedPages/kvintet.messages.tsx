import { createFileRoute } from "@tanstack/react-router"

import { requireOnboarded } from "@/app/requireOnboarded"

import { ChatPanel } from "@/features/chat/components/ChatPanel"
import { KvintetMessagesPage } from "@/features/kvintet/components/KvintetMessagesPage"

export const Route = createFileRoute("/_ProtectedPages/kvintet/messages")({
  beforeLoad: requireOnboarded,
  component: KvintetMessagesRoute,
})

function KvintetMessagesRoute() {
  return (
    <KvintetMessagesPage
      renderChat={({ kvintetId, currentUserId, members }) => (
        <ChatPanel
          key={kvintetId}
          kvintetId={kvintetId}
          currentUserId={currentUserId}
          members={members}
        />
      )}
    />
  )
}
