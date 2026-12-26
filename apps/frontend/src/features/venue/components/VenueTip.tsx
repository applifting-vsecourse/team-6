import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import type { VenueLook } from "@/features/venue/lib/venueText"

import { VenueSummary } from "./VenueSummary"
import { WhereToMeetCard } from "./WhereToMeetCard"

type VenueTipProps = {
  venue: VenueLook
  date: string
  onSuggest?: () => void
  isSuggesting?: boolean
  onDetails?: () => void
  onHide?: () => void
  isHiding?: boolean
  /** In the narrow preview column of the admin form. */
  isCompact?: boolean
}

/** State A: a partner venue near everyone, nobody has suggested it yet. */
export function VenueTip({
  venue,
  date,
  onSuggest,
  isSuggesting,
  onDetails,
  onHide,
  isHiding,
  isCompact,
}: VenueTipProps) {
  const { t } = useTranslation()

  return (
    <WhereToMeetCard
      title={t("venue.title")}
      date={date}
    >
      <p className="text-compact font-medium text-foreground">{t("venue.tip.heading")}</p>
      <VenueSummary
        venue={venue}
        isLarge={!isCompact}
      />
      <div className={cn("flex flex-wrap gap-2", !isCompact && "max-md:flex-col")}>
        <Button
          onClick={onSuggest}
          disabled={isSuggesting}
        >
          {t("venue.suggest")}
        </Button>
        <Button
          variant="ghost"
          onClick={onDetails}
        >
          {t("venue.details")}
        </Button>
      </div>
      <div className="flex items-start justify-between gap-4 border-t border-border pt-3.5">
        <p className="text-small text-muted-foreground">{t("venue.tip.disclosure")}</p>
        <Button
          variant="link"
          onClick={onHide}
          disabled={isHiding}
          className="h-auto p-0 text-small font-normal text-highlight underline"
        >
          {t("venue.tip.hide")}
        </Button>
      </div>
    </WhereToMeetCard>
  )
}
