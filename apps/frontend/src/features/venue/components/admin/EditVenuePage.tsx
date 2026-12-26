import { useTranslation } from "react-i18next"

import { StateAlert } from "@/components/StateAlert"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatCalendarDate } from "@/lib/date"
import { getErrorMessage } from "@/lib/errorMessage"

import type { VenueDetail } from "@/features/venue/api/adminVenueApi"
import { useVenueDetail } from "@/features/venue/hooks/useAdminVenues"
import { parseDay } from "@/features/venue/lib/day"
import { toFormValues } from "@/features/venue/lib/venueForm"

import { VenueForm } from "./VenueForm"
import { VenuePageLayout } from "./VenuePageLayout"

const dateOf = (day: string | null) => (day ? formatCalendarDate(parseDay(day)) : null)

function useSubtitle() {
  const { t } = useTranslation()
  return ({ status, partnerFrom, partnerUntil }: VenueDetail) => {
    if (status === "ENDED") return t("venue.form.endedSubtitle")
    const from = dateOf(partnerFrom)
    const until = dateOf(partnerUntil)
    const period =
      from && until
        ? t("venue.form.period", { from, until })
        : from
          ? t("venue.form.periodFrom", { from })
          : until
            ? t("venue.form.periodUntil", { until })
            : null
    return [period, t("venue.form.editSubtitle")].filter(Boolean).join(" ")
  }
}

export function EditVenuePage({ venueId }: { venueId: string }) {
  const { t } = useTranslation()
  const subtitle = useSubtitle()
  const { data: venue, error, isError, refetch } = useVenueDetail(venueId)

  return (
    <VenuePageLayout
      title={
        venue ? t("venue.form.editTitle", { name: venue.name }) : t("venue.form.editTitleLoading")
      }
      subtitle={venue ? subtitle(venue) : undefined}
    >
      {venue ? (
        <VenueForm
          venue={venue}
          initialValues={toFormValues(venue)}
        />
      ) : isError ? (
        <StateAlert
          title={t("venue.form.loadError")}
          text={getErrorMessage(error)}
        >
          <Button
            variant="outline"
            onClick={() => void refetch()}
          >
            {t("common.retry")}
          </Button>
        </StateAlert>
      ) : (
        <Skeleton className="h-150 w-full rounded-xl" />
      )}
    </VenuePageLayout>
  )
}
