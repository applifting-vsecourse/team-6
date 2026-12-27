import { useTranslation } from "react-i18next"

/** The line under a list that shows only the best few of the kvintets it counts. */
export function MoreKvintets({ count }: { count: number }) {
  const { t } = useTranslation()

  return count > 0 ? (
    <p className="text-small text-muted-foreground">{t("onboarding.preview.more", { count })}</p>
  ) : null
}
