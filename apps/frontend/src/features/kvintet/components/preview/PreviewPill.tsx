import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { formatNumber } from "@/lib/date"

import type { PreviewState } from "@/features/kvintet/api/kvintetPreviewQueryOptions"
import { MiniKvintet } from "@/features/kvintet/components/preview/MiniKvintet"
import { MoreKvintets } from "@/features/kvintet/components/preview/MoreKvintets"
import { PreviewError } from "@/features/kvintet/components/preview/PreviewError"
import { previewLabel } from "@/features/kvintet/lib/previewLabel"

/**
 * The preview on a narrow screen (Figma M3d): the count in a pill under the onboarding's buttons,
 * and "See them" opens the best few in a sheet over the step.
 * On purpose it never speaks of interests, unlike the wide panel: Figma's pill and its footnote
 * read the same on every step.
 */
export function PreviewPill({ preview }: { preview: PreviewState }) {
  const { t } = useTranslation()
  const { data } = preview

  return (
    <div
      data-testid="preview-pill"
      className="flex min-h-13 items-center justify-between gap-3 rounded-md border border-border bg-card px-4 py-1"
    >
      {preview.isError ? (
        <PreviewError preview={preview} />
      ) : data ? (
        <>
          <p
            role="status"
            className="min-w-0 text-compact text-foreground"
          >
            {data.count > 0 ? (
              <>
                <span className="mr-1 font-semibold text-highlight">
                  {formatNumber(data.count)}
                </span>{" "}
              </>
            ) : null}
            {previewLabel(t, data)}
          </p>
          {data.count > 0 ? (
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  type="button"
                  variant="link"
                  className="h-11 shrink-0 px-0 text-highlight"
                >
                  {t("onboarding.preview.seeThem")}
                </Button>
              </DialogTrigger>
              <DialogContent
                isBottomSheet
                className="grid-cols-1 content-start"
              >
                <DialogHeader className="text-left">
                  <DialogTitle className="pr-8 text-h3 font-semibold">
                    {`${formatNumber(data.count)} ${previewLabel(t, data)}`}
                  </DialogTitle>
                  <DialogDescription className="text-small">
                    {t("onboarding.preview.footnoteAnswers")}
                  </DialogDescription>
                </DialogHeader>
                <ul className="flex flex-col gap-4">
                  {data.items.map((kvintet) => (
                    <MiniKvintet
                      key={kvintet.id}
                      kvintet={kvintet}
                    />
                  ))}
                </ul>
                <MoreKvintets count={data.count - data.items.length} />
              </DialogContent>
            </Dialog>
          ) : null}
        </>
      ) : (
        <Skeleton className="h-4 w-48" />
      )}
    </div>
  )
}
