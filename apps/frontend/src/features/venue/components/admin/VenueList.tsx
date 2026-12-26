import { useState } from "react"
import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"

import type { VenueRowData } from "@/features/venue/api/adminVenueApi"
import { useVenueAction } from "@/features/venue/hooks/useAdminVenues"

import { PauseVenueDialog } from "./PauseVenueDialog"
import { VENUE_GRID, VenueRow } from "./VenueRow"

export function VenueList({ venues }: { venues: VenueRowData[] }) {
  const { t } = useTranslation()
  const action = useVenueAction()
  const [pausing, setPausing] = useState<VenueRowData | null>(null)

  return (
    <Card className="gap-0 py-0">
      <div className="flex flex-col gap-3 border-b p-4 md:flex-row md:items-center md:justify-between md:gap-6 md:px-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-h3">{t("venue.admin.title")}</h2>
          <p className="text-small text-muted-foreground">{t("venue.admin.description")}</p>
        </div>
        <Button asChild>
          <Link to={ROUTES.adminVenueNew}>{t("venue.admin.add")}</Link>
        </Button>
      </div>
      {venues.length === 0 ? (
        <p className="px-4 py-6 text-muted-foreground md:px-5">{t("venue.admin.empty")}</p>
      ) : (
        <>
          {/* Every row names its own numbers for a screen reader, so the heading is only drawn. */}
          <div
            aria-hidden="true"
            className={`border-b px-5 py-2 font-mono text-meta tracking-meta text-muted-foreground uppercase max-lg:hidden ${VENUE_GRID}`}
          >
            <span>{t("venue.admin.columns.venue")}</span>
            <span>{t("venue.admin.columns.area")}</span>
            <span>{t("venue.admin.columns.offer")}</span>
            <span>{t("venue.admin.columns.suggested")}</span>
            <span>{t("venue.admin.columns.chosen")}</span>
            <span>{t("venue.admin.columns.status")}</span>
          </div>
          <ul className="divide-y">
            {venues.map((venue) => (
              <VenueRow
                key={venue.id}
                venue={venue}
                isBusy={action.isPending}
                onPause={() => setPausing(venue)}
                onResume={() => action.mutate({ id: venue.id, action: "resume" })}
              />
            ))}
          </ul>
          <p className="border-t px-4 py-3 text-small text-muted-foreground md:px-5">
            {t("venue.admin.note")}
          </p>
        </>
      )}
      <PauseVenueDialog
        venueName={pausing?.name ?? ""}
        isOpen={pausing !== null}
        isPausing={action.isPending}
        onClose={() => setPausing(null)}
        onConfirm={() => {
          if (!pausing) return
          action.mutate({ id: pausing.id, action: "pause" }, { onSettled: () => setPausing(null) })
        }}
      />
    </Card>
  )
}
