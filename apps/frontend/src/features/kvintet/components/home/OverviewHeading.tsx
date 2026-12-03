import { useTranslation } from "react-i18next"

import { czechVocative } from "@/lib/vocative"

/** The greeting, the only `h1` of Home and the first thing in `main`, whatever state Home is in. */
export function OverviewHeading({
  firstName,
  subtitle,
}: {
  firstName?: string
  subtitle?: string
}) {
  const { t, i18n } = useTranslation()
  // Czech addresses a person in the 5th case ("Ahoj, Lenko"); the other languages use the name.
  const name = firstName && i18n.resolvedLanguage === "cs" ? czechVocative(firstName) : firstName

  return (
    <div className="flex flex-col gap-1.5">
      <h1 className="text-h1-mobile font-semibold text-foreground md:text-h1">
        {name ? t("overview.greeting", { name }) : t("overview.greetingAnonymous")}
      </h1>
      {subtitle ? (
        <p className="text-compact text-muted-foreground md:text-lead">{subtitle}</p>
      ) : null}
    </div>
  )
}
