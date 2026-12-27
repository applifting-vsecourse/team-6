import { useTranslation } from "react-i18next"

/** The captions under the ring, one per scene; CSS shows the current one. */
export function Tray() {
  const { t } = useTranslation()

  return (
    <div className="ci-tray">
      <div className="ci-t-feed">
        <div>
          <p className="ci-feed-title">{t("landing.animation.feedTitle")}</p>
          <p className="ci-feed-meta">{t("landing.animation.feedMeta")}</p>
        </div>
        <span className="ci-join">
          {t("landing.animation.join")}
          <i className="ci-tap" />
        </span>
      </div>
      <div className="ci-t-alone">
        <p className="ci-feed-meta">{t("landing.animation.aloneMeta")}</p>
        <p className="ci-feed-title">{t("landing.animation.aloneTitle")}</p>
      </div>
      <div className="ci-t-slogan">
        <p className="ci-feed-title">{t("landing.animation.sloganLead")}</p>
        <p className="ci-feed-title ci-accent">{t("landing.animation.sloganAsk")}</p>
      </div>
    </div>
  )
}
