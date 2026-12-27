import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Button } from "@/components/ui/button"

/** The last block of the landing page: one more way in, and a link to the community rules. */
export function ClosingSignUp({ isSignedIn }: { isSignedIn: boolean }) {
  const { t } = useTranslation()

  return (
    <section className="flex flex-col gap-4 max-md:hidden md:gap-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between md:gap-6">
        <div className="flex flex-col gap-1.5">
          <h2 className="text-h3">{t("landing.ready.title")}</h2>
          <p className="text-compact text-muted-foreground">{t("landing.ready.text")}</p>
        </div>
        <Button asChild>
          {isSignedIn ? (
            <Link to={ROUTES.overview}>{t("landing.goToOverview")}</Link>
          ) : (
            <Link to={ROUTES.signup}>{t("landing.createAccount")}</Link>
          )}
        </Button>
      </div>
      <p className="text-small text-muted-foreground">
        {t("landing.rules.text")}{" "}
        <Link
          to={ROUTES.codeOfConduct}
          className="text-foreground underline underline-offset-4"
        >
          {t("landing.rules.link")}
        </Link>
      </p>
    </section>
  )
}
