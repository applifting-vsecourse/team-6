import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Blobatar } from "@/components/ui/blobatar"
import { Button } from "@/components/ui/button"

import { HeroPanel } from "@/features/kvintet/components/home/HeroPanel"
import { HomeHero } from "@/features/kvintet/components/home/HomeHero"
import { InfoBlock } from "@/features/kvintet/components/home/InfoBlock"
import { InfoBlocks } from "@/features/kvintet/components/home/InfoBlocks"

/** Home could not load (Figma H6, M25): try again, or look around in the feed, which loads apart. */
export function HomeError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation()

  return (
    <div
      role="alert"
      className="flex flex-col gap-7"
    >
      <HomeHero
        eyebrow={t("overview.error.eyebrow")}
        isEyebrowDestructive
        title={t("overview.error.title")}
        actions={
          <>
            <Button onClick={onRetry}>{t("common.retry")}</Button>
            <Button
              variant="ghost"
              asChild
            >
              <Link to={ROUTES.kvintetFeed}>{t("overview.error.feed")}</Link>
            </Button>
          </>
        }
        media={
          <HeroPanel>
            <Blobatar
              name="home-error"
              className="size-28"
            />
          </HeroPanel>
        }
      >
        <p className="text-compact text-muted-foreground">{t("overview.error.text")}</p>
      </HomeHero>
      <InfoBlocks>
        <InfoBlock title={t("overview.error.hintConnection.title")}>
          {t("overview.error.hintConnection.text")}
        </InfoBlock>
        <InfoBlock title={t("overview.error.hintFeed.title")}>
          {t("overview.error.hintFeed.text")}
        </InfoBlock>
        <InfoBlock title={t("overview.error.hintStuck.title")}>
          {t("overview.error.hintStuck.text")}
        </InfoBlock>
      </InfoBlocks>
    </div>
  )
}
