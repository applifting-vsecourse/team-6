import { Navigate } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { StateAlert } from "@/components/StateAlert"
import { Button } from "@/components/ui/button"

import {
  ActiveKvintetPage,
  type LastMessagePreview,
} from "@/features/kvintet/components/ActiveKvintetPage"
import { FormingKvintetPage } from "@/features/kvintet/components/FormingKvintetPage"
import { useMyKvintet } from "@/features/kvintet/hooks/useMyKvintet"

type KvintetPageProps = {
  ownSeed: string
  currentUserId: string | undefined
  lastMessage: LastMessagePreview | undefined
  unreadCount: number
  onSendIcebreaker: (question: string) => void
  isSendingIcebreaker: boolean
}

/**
 * Your own kvintet: the forming or the active page, and a way back to Home for anyone else.
 * The chat and the session belong to other features, so the route hands in what the page shows.
 */
export function KvintetPage({ ownSeed, ...chat }: KvintetPageProps) {
  const { t } = useTranslation()
  const myKvintet = useMyKvintet()
  const kvintet = myKvintet.data

  if (myKvintet.isLoading) {
    return (
      <p
        role="status"
        className="mx-auto w-full max-w-7xl px-6 py-12 text-small text-muted-foreground md:px-16 lg:px-28"
      >
        {t("overview.loading")}
      </p>
    )
  }
  if (myKvintet.isError) {
    return (
      <div className="mx-auto w-full max-w-7xl px-6 py-12 md:px-16 lg:px-28">
        <StateAlert
          title={t("overview.error.title")}
          text={t("overview.error.text")}
        >
          <Button
            variant="outline"
            className="bg-card text-foreground"
            onClick={() => void myKvintet.refetch()}
          >
            {t("common.retry")}
          </Button>
        </StateAlert>
      </div>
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
