import { useTranslation } from "react-i18next"

import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

export function KvintetFeedSkeleton() {
  const { t } = useTranslation()

  return (
    <div
      role="status"
      className="flex flex-col gap-3.5"
    >
      <ul
        aria-hidden
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        {Array.from({ length: 3 }, (_, index) => (
          <li
            key={index}
            // A phone fits one card, a tablet two.
            className={cn(index === 1 && "max-sm:hidden", index === 2 && "max-lg:hidden")}
          >
            <Card className="gap-3.5 overflow-hidden rounded-lg px-4.5 py-0 pb-4.5">
              <Skeleton className="-mx-4.5 h-40 rounded-none sm:h-47.5" />
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="h-5 w-4/5" />
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-3/5" />
              <Skeleton className="h-11 w-full" />
            </Card>
          </li>
        ))}
      </ul>
      <p className="text-small text-muted-foreground">{t("kvintet.loading")}</p>
    </div>
  )
}
