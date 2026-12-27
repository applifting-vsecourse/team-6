import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { cn } from "@/lib/utils"

import { formingPreviewQueryOptions } from "@/features/kvintet/api/formingPreviewQueryOptions"
import {
  kvintetFeedQueryOptions,
  suggestedKvintets,
} from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { KvintetDetailsDialog } from "@/features/kvintet/components/KvintetDetailsDialog"
import { CardLink } from "@/features/kvintet/components/landing/CardLink"
import { FormingCard } from "@/features/kvintet/components/landing/FormingCard"
import { useJoinKvintet } from "@/features/kvintet/hooks/useJoinKvintet"

// Figma A1 shows three cards.
const STRIP_SIZE = 3

/**
 * "Forming right now". A visitor sees the newest forming kvintets, anonymised by the server, and
 * is asked to sign up. Someone signed in without a kvintet (`canJoin`) sees the top suggestions
 * of their own feed instead, because only the feed carries what the details view shows; if the
 * feed is refused (an unfinished profile), they get the public ones with a way Home. Renders
 * nothing while loading, on an error and when there are none, so no heading ever stands over an
 * empty strip.
 */
export function FormingStrip({ canJoin = false }: { canJoin?: boolean }) {
  const { t } = useTranslation()
  const preview = useQuery(formingPreviewQueryOptions())
  const feed = useQuery({ ...kvintetFeedQueryOptions(), enabled: canJoin })
  const join = useJoinKvintet()
  const own = canJoin && feed.data ? suggestedKvintets(feed.data).slice(0, STRIP_SIZE) : undefined
  const items = canJoin && feed.isPending ? undefined : (own ?? preview.data?.items)
  if (!items?.length) return null

  const action = (index: number) => {
    const detailed = own?.[index]
    if (detailed) {
      return (
        <KvintetDetailsDialog
          kvintet={detailed}
          isJoining={join.isPending && join.variables === detailed.id}
          isDisabled={join.isPending}
          onJoin={join.mutate}
          triggerLabel={t("kvintet.details.open")}
          triggerClassName="mt-auto w-full"
        />
      )
    }
    return canJoin ? (
      <CardLink
        to={ROUTES.overview}
        label={t("landing.goToOverview")}
      />
    ) : (
      <CardLink
        to={ROUTES.signup}
        label={t("landing.forming.join")}
      />
    )
  }

  return (
    <section
      aria-labelledby="forming-strip-title"
      className="flex flex-col gap-3.5 max-md:pb-9 md:gap-6"
    >
      <div className="flex flex-col gap-1.5">
        <h2
          id="forming-strip-title"
          className="text-h2"
        >
          {t("landing.forming.title")}
        </h2>
        <p className="text-compact text-muted-foreground md:text-lead">
          {t("landing.forming.lead")}
        </p>
      </div>
      <ul className="grid gap-4.5 md:grid-cols-3">
        {items.map((kvintet, index) => (
          // Figma M1 shows two on a phone, A1 three.
          <li
            key={kvintet.id}
            className={cn("min-w-0", index >= 2 && "max-md:hidden")}
          >
            <FormingCard
              kvintet={kvintet}
              action={action(index)}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
