import { Link } from "@tanstack/react-router"
import { Check } from "lucide-react"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { GazeBlobatar } from "@/components/GazeBlobatar"
import { Button } from "@/components/ui/button"

import { HeroPanel, HomeHero } from "@/features/kvintet/components/home/HomeHero"
import { InfoBlock, InfoBlocks } from "@/features/kvintet/components/home/InfoBlocks"

const STEPS = [
  { key: "role", isDone: true },
  { key: "days", isDone: false },
  { key: "expectations", isDone: false },
] as const

/** Home before the profile is finished (Figma H1, M27). The step count is as static as it was. */
export function ProfileNotFinishedHome({ seed }: { seed: string }) {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-7">
      <HomeHero
        eyebrow={t("overview.profileNotFinished.stepBadge")}
        title={t("overview.profileNotFinished.title")}
        actions={
          <Button asChild>
            <Link to={ROUTES.onboarding}>{t("overview.profileNotFinished.button")}</Link>
          </Button>
        }
        media={
          <HeroPanel>
            <div className="size-28 overflow-hidden rounded-full">
              <GazeBlobatar
                name={seed}
                animate="always"
                travel={7}
                className="size-28"
              />
            </div>
          </HeroPanel>
        }
      >
        <p className="text-compact text-muted-foreground">
          {t("overview.profileNotFinished.description")}
        </p>
        <ul
          aria-label={t("overview.profileNotFinished.title")}
          className="flex flex-col divide-y divide-border border-y border-border"
        >
          {STEPS.map(({ key, isDone }) => (
            <li
              key={key}
              className="flex items-center justify-between gap-3 py-2 text-small"
            >
              <span className="flex items-center gap-2 text-foreground">
                {isDone ? (
                  <Check
                    aria-hidden
                    className="size-3.5 text-highlight"
                  />
                ) : null}
                {t(`overview.profileNotFinished.steps.${key}`)}
              </span>
              <span className={isDone ? "text-highlight" : "text-muted-foreground"}>
                {isDone
                  ? t("overview.profileNotFinished.steps.done")
                  : t("overview.profileNotFinished.steps.aboutMinute")}
              </span>
            </li>
          ))}
        </ul>
      </HomeHero>
      <InfoBlocks>
        {(["hint1", "hint2", "hint3"] as const).map((hint) => (
          <InfoBlock
            key={hint}
            title={t(`overview.profileNotFinished.${hint}.title`)}
          >
            {t(`overview.profileNotFinished.${hint}.text`)}
          </InfoBlock>
        ))}
      </InfoBlocks>
    </div>
  )
}
