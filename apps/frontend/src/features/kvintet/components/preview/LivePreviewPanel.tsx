import { useTranslation } from "react-i18next"

import { Skeleton } from "@/components/ui/skeleton"
import { formatNumber } from "@/lib/date"

import type { PreviewState } from "@/features/kvintet/api/kvintetPreviewQueryOptions"
import { MiniKvintet } from "@/features/kvintet/components/preview/MiniKvintet"
import { MoreKvintets } from "@/features/kvintet/components/preview/MoreKvintets"
import { PreviewError } from "@/features/kvintet/components/preview/PreviewError"
import { previewLabel } from "@/features/kvintet/lib/previewLabel"

const PANEL_ITEMS = 3

type LivePreviewPanelProps = {
  preview: PreviewState
  /** The page asks about interests, so the count and the note speak of them. */
  isAboutInterests: boolean
}

/** The "Live preview" beside the onboarding on a wide screen (Figma B1d). */
export function LivePreviewPanel({ preview, isAboutInterests }: LivePreviewPanelProps) {
  const { t } = useTranslation()
  const { data } = preview

  return (
    <aside
      data-testid="live-preview"
      className="flex min-w-0 flex-col gap-4.5 border-t border-border pt-4.5"
    >
      {preview.isError ? (
        <PreviewError preview={preview} />
      ) : data ? (
        <>
          <p
            role="status"
            className="flex flex-wrap items-baseline gap-x-3 border-b border-border pb-4.5"
          >
            {data.count > 0 ? (
              <>
                <span className="text-display font-semibold text-highlight">
                  {formatNumber(data.count)}
                </span>{" "}
              </>
            ) : null}
            <span className="text-lead text-muted-foreground">
              {previewLabel(t, data, isAboutInterests)}
            </span>
          </p>
          {data.items.length > 0 ? (
            <ul className="flex flex-col gap-4.5">
              {data.items.slice(0, PANEL_ITEMS).map((kvintet) => (
                <MiniKvintet
                  key={kvintet.id}
                  kvintet={kvintet}
                />
              ))}
            </ul>
          ) : null}
          <MoreKvintets count={data.count - Math.min(data.items.length, PANEL_ITEMS)} />
          <p className="text-small text-muted-foreground">
            {t(
              isAboutInterests
                ? "onboarding.preview.footnoteInterests"
                : "onboarding.preview.footnoteAnswers",
            )}
          </p>
        </>
      ) : (
        <div className="flex flex-col gap-4.5">
          <Skeleton className="h-14 w-56" />
          <Skeleton className="h-33 w-full" />
          <Skeleton className="h-33 w-full" />
        </div>
      )}
    </aside>
  )
}
