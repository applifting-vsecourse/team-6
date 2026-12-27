import { useTranslation } from "react-i18next"

import { Skeleton } from "@/components/ui/skeleton"

import { META_LABEL, PAGE_CLASS } from "@/features/kvintet/lib/pageStyles"

/** The kvintet page while it loads (Figma KP6, MKP6): its shape, so the page does not jump. */
export function KvintetPageLoading() {
  const { t } = useTranslation()

  return (
    <div className="w-full px-4">
      <div
        role="status"
        className={PAGE_CLASS}
      >
        <span className="sr-only">{t("kvintet.page.loading")}</span>
        <div className="flex flex-col gap-1.5">
          <p className={META_LABEL}>{t("kvintet.page.eyebrow")}</p>
          <Skeleton className="h-8 w-full max-w-96" />
        </div>
        <Skeleton className="h-56 w-full rounded-lg md:h-75" />
        <div
          aria-hidden
          className="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
        >
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-5 w-3/5" />
            <Skeleton className="h-3 w-4/5" />
            <Skeleton className="h-10 w-32" />
          </div>
          <div className="flex flex-col gap-6 py-2">
            {[0, 1, 2].map((row) => (
              <div
                key={row}
                className="flex items-center gap-3"
              >
                <Skeleton className="size-8 shrink-0 rounded-full" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-3 w-4/5" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
