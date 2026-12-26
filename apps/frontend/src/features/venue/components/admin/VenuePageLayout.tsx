import type { ReactNode } from "react"
import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Seo } from "@/components/Seo"

type VenuePageLayoutProps = { title: string; subtitle?: string; children: ReactNode }

export function VenuePageLayout({ title, subtitle, children }: VenuePageLayoutProps) {
  const { t } = useTranslation()

  return (
    <div className="mx-auto flex w-full max-w-300 flex-col gap-6 px-4 pt-7 pb-8 md:gap-8 md:py-12">
      <Seo title={title} />
      <div className="flex flex-col gap-1">
        <Link
          to={ROUTES.admin}
          className="self-start text-small text-muted-foreground hover:text-foreground"
        >
          ← {t("nav.admin")}
        </Link>
        <h1 className="text-h1-mobile font-semibold wrap-anywhere md:text-h1">{title}</h1>
        {subtitle ? <p className="text-compact text-muted-foreground">{subtitle}</p> : null}
      </div>
      {children}
    </div>
  )
}
