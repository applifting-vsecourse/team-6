import type { ReactNode } from "react"
import { Navigate } from "@tanstack/react-router"

import { ROUTES } from "@/app/routes"

import {
  ActiveKvintetPage,
  type LastMessagePreview,
} from "@/features/kvintet/components/ActiveKvintetPage"
import { FormingKvintetPage } from "@/features/kvintet/components/FormingKvintetPage"
import { KvintetPageError } from "@/features/kvintet/components/KvintetPageError"
import { KvintetPageLoading } from "@/features/kvintet/components/KvintetPageLoading"
import { useMyKvintet } from "@/features/kvintet/hooks/useMyKvintet"

type KvintetPageProps = {
  ownSeed: string
  currentUserId: string | undefined
  lastMessage: LastMessagePreview | undefined
  unreadCount: number
  onSendIcebreaker: (question: string) => void
  isSendingIcebreaker: boolean
  whereToMeet?: ReactNode
}

/**
 * Your own kvintet: the forming or the active page, and a way back to Home for anyone else.
 * The chat and the session belong to other features, so the route hands in what the page shows.
 */
export function KvintetPage({ ownSeed, ...chat }: KvintetPageProps) {
  const myKvintet = useMyKvintet()
  const kvintet = myKvintet.data

  if (myKvintet.isLoading) return <KvintetPageLoading />
  if (myKvintet.isError) {
    return (
      <KvintetPageError
        ownSeed={ownSeed}
        onRetry={() => void myKvintet.refetch()}
      />
    )
  }
  if (!kvintet) {
    return (
      <Navigate
        to={ROUTES.overview}
        replace
      />
    )
  }
  // First time in this active kvintet: the "Kvintet begins" page, once.
  if (kvintet.status === "ACTIVE" && !kvintet.beginsSeen) {
    return (
      <Navigate
        to={ROUTES.kvintetBegins}
        replace
      />
    )
  }
  return kvintet.status === "FORMING" ? (
    <FormingKvintetPage
      kvintet={kvintet}
      ownSeed={ownSeed}
    />
  ) : (
    <ActiveKvintetPage
      kvintet={kvintet}
      ownSeed={ownSeed}
      {...chat}
    />
  )
}
