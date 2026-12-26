import { useTranslation } from "react-i18next"

import { StateAlert } from "@/components/StateAlert"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/errorMessage"

import { useVenueOverview } from "@/features/venue/hooks/useAdminVenues"

import { VenueList } from "./VenueList"
import { VenueTiles } from "./VenueTiles"

/** The partner venues part of the admin overview (Figma G3). */
export function AdminVenues() {
  const { t } = useTranslation()
  const { data, error, isError, refetch } = useVenueOverview()

  if (isError && !data) {
    return (
      <StateAlert
        title={t("venue.admin.errorTitle")}
        text={getErrorMessage(error)}
      >
        <Button
          variant="outline"
          className="bg-card text-foreground max-sm:w-full"
          onClick={() => void refetch()}
        >
          {t("common.retry")}
        </Button>
      </StateAlert>
    )
  }

  return (
    <>
      <div className="flex flex-col gap-2.5 md:gap-3">
        <h2 className="text-h3 font-semibold">{t("venue.admin.title")}</h2>
        <VenueTiles overview={data} />
      </div>
      {data ? <VenueList venues={data.venues} /> : <Skeleton className="h-80 w-full rounded-xl" />}
    </>
  )
}
