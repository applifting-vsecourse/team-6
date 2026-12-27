import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Button } from "@/components/ui/button"

import { ErrorScene } from "@/features/kvintet/components/ErrorScene"
import { HomeHero } from "@/features/kvintet/components/home/HomeHero"
import { InfoBlock } from "@/features/kvintet/components/home/InfoBlock"
import { InfoBlocks } from "@/features/kvintet/components/home/InfoBlocks"
import { META_LABEL, PAGE_CLASS } from "@/features/kvintet/lib/pageStyles"

/** The kvintet page could not load (Figma KP7, MKP7). */
export function KvintetPageError({ ownSeed, onRetry }: { ownSeed: string; onRetry: () => void }) {
  const { t } = useTranslation()

  return (
    <div className="w-full px-4 text-foreground">
      <div
        role="alert"
        className={PAGE_CLASS}
      >
        <div className="flex flex-col gap-1.5">
          <p className={META_LABEL}>{t("kvintet.page.eyebrow")}</p>
          <h1 className="text-h1-mobile font-semibold text-foreground md:text-h1">
            {t("kvintet.page.errorTitle")}
          </h1>
        </div>
        <HomeHero
          eyebrow={t("overview.error.eyebrow")}
          isEyebrowDestructive
          title={t("overview.error.text")}
          titleClassName="line-clamp-none text-h2 md:text-h2"
          actions={
            <>
              <Button
                className="max-md:w-full"
                onClick={onRetry}
              >
                {t("common.retry")}
              </Button>
              <Button
                variant="ghost"
                className="max-md:w-full"
                asChild
              >
                <Link to={ROUTES.overview}>{t("kvintet.page.backHome")}</Link>
              </Button>
            </>
          }
          media={<ErrorScene ownSeed={ownSeed} />}
        />
        <InfoBlocks>
          <InfoBlock title={t("overview.error.hintConnection.title")}>
            {t("overview.error.hintConnection.text")}
          </InfoBlock>
          <InfoBlock title={t("kvintet.page.hintSafeTitle")}>
            {t("kvintet.page.hintSafeText")}
          </InfoBlock>
          <InfoBlock title={t("overview.error.hintStuck.title")}>
            {t("overview.error.hintStuck.text")}
          </InfoBlock>
        </InfoBlocks>
      </div>
    </div>
  )
}
