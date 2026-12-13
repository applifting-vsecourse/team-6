import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Button } from "@/components/ui/button"

import type { OnboardingPageId } from "@/features/profile/lib/onboardingPages"

/** The "Edit" link of a section: it opens the onboarding page that asks for those answers. */
export function EditLink({ page }: { page: OnboardingPageId }) {
  const { t } = useTranslation()
  return (
    <Button
      asChild
      variant="ghost"
      className="h-auto p-0 text-label font-medium text-foreground hover:bg-transparent hover:text-muted-foreground md:px-4.5 md:py-2.75"
    >
      <Link
        to={ROUTES.onboarding}
        search={{ page, from: "profile" }}
      >
        {t("common.edit")}
      </Link>
    </Button>
  )
}
