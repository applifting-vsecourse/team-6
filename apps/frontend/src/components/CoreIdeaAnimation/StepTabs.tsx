import { useTranslation } from "react-i18next"

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { STEPS } from "./seats"
import { stepMs } from "./useCoreIdeaTimeline"

type StepTabsProps = {
  step: (typeof STEPS)[number]
  isDesktop: boolean
  onPick: (step: number) => void
}

/** The step tabs under the stage; the current one fills up while its scene plays. */
export function StepTabs({ step, isDesktop, onPick }: StepTabsProps) {
  const { t } = useTranslation()

  return (
    <Tabs
      value={String(step)}
      onValueChange={(value) => onPick(Number(value))}
    >
      <TabsList
        variant="line"
        aria-label={t("landing.howItWorks")}
        className="h-auto w-full items-start gap-2 p-0 group-data-[orientation=horizontal]/tabs:h-auto md:gap-4"
      >
        {STEPS.map((n) => (
          <TabsTrigger
            key={n}
            value={String(n)}
            className="h-auto cursor-pointer flex-col items-start justify-start gap-1.5 rounded-t-[2px] rounded-b-none border-0 border-t-[3px] border-border px-0 pt-2 pb-0 text-left whitespace-normal text-muted-foreground after:hidden not-data-[state=active]:hover:border-muted-foreground data-[state=active]:text-foreground md:gap-2"
          >
            {n === step ? (
              <span
                aria-hidden="true"
                className="ci-progress absolute inset-x-0 -top-[3px] h-[3px] rounded-[2px] bg-highlight"
                style={{ animationDuration: `${stepMs(n, isDesktop)}ms` }}
              />
            ) : null}
            <span className="font-mono text-meta tracking-[0.08em] text-muted-foreground uppercase group-data-[state=active]/tabs-list:text-highlight max-md:hidden">
              {`0${n + 1}`}
            </span>
            <span className="text-small font-normal md:text-compact md:font-medium">
              {t(`landing.animation.step${n}Title`)}
            </span>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
