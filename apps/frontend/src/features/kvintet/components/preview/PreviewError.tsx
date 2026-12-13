import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { getErrorMessage } from "@/lib/errorMessage"

import type { PreviewState } from "@/features/kvintet/api/kvintetPreviewQueryOptions"

/** The preview is an extra: its failure is told here and never stands in the way of Continue. */
export function PreviewError({ preview }: { preview: PreviewState }) {
  const { t } = useTranslation()

  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3">
      <p
        role="alert"
        className="min-w-0 text-small text-muted-foreground"
      >
        {getErrorMessage(preview.error)}
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => void preview.refetch()}
        className="bg-card"
      >
        {t("common.retry")}
      </Button>
    </div>
  )
}
