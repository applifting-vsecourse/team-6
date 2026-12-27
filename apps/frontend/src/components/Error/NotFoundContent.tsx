import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Button } from "@/components/ui/button"

import { ErrorLayout } from "./ErrorLayout"

/** The 404 itself, for routes that already render the page chrome around their outlet. */
export function NotFoundContent() {
  const { t } = useTranslation()

  return (
    <div className="pt-20 pb-22 md:pt-30">
      <ErrorLayout
        seed="seat-7"
        eyebrow="404"
        title={t("errors.pageNotFound")}
        description={t("errors.pageNotFoundDescription")}
        action={
          <Button asChild>
            <Link to={ROUTES.home}>{t("common.goHome")}</Link>
          </Button>
        }
      />
    </div>
  )
}
