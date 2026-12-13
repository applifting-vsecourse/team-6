import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { SUPPORT_EMAIL } from "@/config/support"

export function Footer() {
  const { t } = useTranslation()

  // On a phone with the bottom tab bar it is hidden; its links are on the profile page.
  return (
    <footer
      data-site-footer
      className="border-t border-border bg-background px-4 py-6 md:py-0"
    >
      <div className="mx-auto flex w-full max-w-300 flex-col gap-2.5 md:h-16 md:flex-row md:items-center md:gap-6">
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-small text-muted-foreground md:gap-6">
          <Link
            to={ROUTES.howItWorks}
            className="hover:underline"
          >
            {t("layout.howItWorks")}
          </Link>
          <Link
            to={ROUTES.codeOfConduct}
            className="hover:underline"
          >
            {t("layout.rules")}
          </Link>
          <Link
            to={ROUTES.privacy}
            className="hover:underline"
          >
            {t("layout.privacy")}
          </Link>
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="hover:underline"
          >
            {/* Shorter on a phone, as in the design; display:none text is not read out. */}
            <span className="md:hidden">{t("layout.support")}</span>
            <span className="hidden md:inline">{t("layout.contactSupport")}</span>
          </a>
        </div>
        <p className="font-mono text-meta tracking-meta text-muted-foreground uppercase md:ml-auto">
          Kvintet · {new Date().getFullYear()}
        </p>
      </div>
    </footer>
  )
}
