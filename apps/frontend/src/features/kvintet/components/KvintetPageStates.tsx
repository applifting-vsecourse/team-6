import { Link } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import errorDark from "@/assets/kvintet-error.dark.svg"
import errorLight from "@/assets/kvintet-error.light.svg"
import { Face } from "@/components/AnonymousBlobatar"
import { ThemedImage } from "@/components/ThemedImage"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useTheme } from "@/lib/theme"

import { HomeHero } from "@/features/kvintet/components/home/HomeHero"
import { InfoBlock, InfoBlocks } from "@/features/kvintet/components/home/InfoBlocks"
import { SKY } from "@/features/kvintet/components/KvintetCover"
import { META_LABEL } from "@/features/kvintet/components/KvintetPageLayout"

const PAGE_CLASS = "mx-auto flex w-full max-w-300 flex-col gap-7 pt-4 pb-10 md:pt-12 md:pb-14"

/** The kvintet page while it loads (Figma KP6, MKP6): its shape, so the page does not jump. */
export function KvintetPageLoading() {
  const { t } = useTranslation()

  return (
    <div className="w-full px-4">
      <div
        role="status"
        className={PAGE_CLASS}
      >
        <span className="sr-only">{t("kvintet.page.loading")}</span>
        <div className="flex flex-col gap-1.5">
          <p className={META_LABEL}>{t("kvintet.page.eyebrow")}</p>
          <Skeleton className="h-8 w-full max-w-96" />
        </div>
        <Skeleton className="h-56 w-full rounded-lg md:h-75" />
        <div
          aria-hidden
          className="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
        >
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-5 w-3/5" />
            <Skeleton className="h-3 w-4/5" />
            <Skeleton className="h-10 w-32" />
          </div>
          <div className="flex flex-col gap-6 py-2">
            {[0, 1, 2].map((row) => (
              <div
                key={row}
                className="flex items-center gap-3"
              >
                <Skeleton className="size-8 shrink-0 rounded-full" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-3 w-4/5" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/** The picture of KP7: the broken plug, with you beside it. Positions are the Figma's 640 x 400. */
function ErrorScene({ ownSeed }: { ownSeed: string }) {
  const { theme } = useTheme()

  return (
    <div
      className="relative h-full min-h-56 overflow-hidden"
      style={{ backgroundColor: SKY[theme] }}
    >
      <div className="absolute inset-x-0 bottom-0 aspect-8/5">
        <ThemedImage
          light={errorLight}
          dark={errorDark}
          className="absolute inset-0 size-full"
        />
        {/* The flat ellipse under your feet, as on a cover; part of the scene, not a UI shadow. */}
        <span
          aria-hidden
          className="absolute top-[86.7%] left-[67.4%] h-[4.5%] w-[19%] rounded-[50%] bg-seat-shadow"
        />
        <Face
          seed={ownSeed || "kvintet-error"}
          motion="always"
          className="absolute top-[54.8%] left-[65%] aspect-square w-[23.75%]"
        />
      </div>
    </div>
  )
}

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
