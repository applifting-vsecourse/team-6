import { useTranslation } from "react-i18next"

import { Skeleton } from "@/components/ui/skeleton"

/** Home while it loads (Figma H5, M24): the hero's shape, so the page does not jump. */
export function HomeLoading() {
  const { t } = useTranslation()

  return (
    <div
      role="status"
      className="flex flex-col gap-4"
    >
      <div
        aria-hidden
        className="grid overflow-hidden rounded-lg border border-border bg-card md:grid-cols-2"
      >
        <div className="order-2 flex flex-col gap-3.5 p-5 md:order-1 md:p-9">
          <Skeleton className="h-3 w-36" />
          <Skeleton className="h-8 w-4/5" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/5" />
          <Skeleton className="h-11 w-40" />
        </div>
        <Skeleton className="order-1 h-48 rounded-none md:order-2 md:h-72" />
      </div>
      <p className="text-small text-muted-foreground">{t("overview.loading")}</p>
    </div>
  )
}
