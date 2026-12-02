import { useTranslation } from "react-i18next"

/** The greeting, the only `h1` of Home and the first thing in `main`, whatever state Home is in. */
export function OverviewHeading({
  firstName,
  subtitle,
}: {
  firstName?: string
  subtitle?: string
}) {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-1.5">
      <h1 className="text-h1-mobile font-semibold text-foreground md:text-h1">
        {firstName ? t("overview.greeting", { name: firstName }) : t("overview.greetingAnonymous")}
      </h1>
      {subtitle ? (
        <p className="text-compact text-muted-foreground md:text-lead">{subtitle}</p>
      ) : null}
    </div>
  )
}
