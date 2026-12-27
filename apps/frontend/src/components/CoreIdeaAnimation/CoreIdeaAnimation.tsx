import { useLayoutEffect, useRef, useState, type CSSProperties } from "react"
import { useTranslation } from "react-i18next"

import { Wordmark } from "@/components/Wordmark"
import type en from "@/i18n/locales/en.json"
import { useMediaQuery } from "@/lib/useMediaQuery"
import { cn } from "@/lib/utils"

import { FormCard } from "./FormCard"
import { SeatRing } from "./SeatRing"
import { STEPS } from "./seats"
import { StepTabs } from "./StepTabs"
import { Tray } from "./Tray"
import { stepStart, useCoreIdeaTimeline } from "./useCoreIdeaTimeline"

import "./core-idea.css"

// The stages are drawn at a fixed size and zoomed to whatever room the page has: the phone one
// only down, the desktop card up to a point. The step tabs under the stage take the rest.
const STAGE = { desktop: { width: 404, height: 508 }, phone: { width: 360, height: 470 } }
const MAX_DESKTOP_FIT = 1.1
// The tabs under the stage: the bar and the title of the step, plus a little air.
const MAX_PHONE_FIT = 300 / 360
const TABS_HEIGHT = 90

type Text = keyof typeof en.landing.animation

/**
 * The core idea of Kvintet in four scenes: you hit a problem, tell us about you, pick a kvintet,
 * it starts and everyone solves someone else's problem. A phone stage and a desktop stage (a list of the
 * steps beside the same card, with a pointer instead of a tap), each drawn at a fixed size and
 * zoomed to fit its parent, so the parent sets how big it is. Only the one that matches the window
 * runs. Purely decorative.
 */
export function CoreIdeaAnimation({ className }: { className?: string }) {
  const { t } = useTranslation()
  const isDesktop = useMediaQuery("(min-width: 768px)")
  const isReducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)")
  // Where the story starts: the beginning, or the step the visitor picked.
  const [from, setFrom] = useState<{ at: number } | undefined>(undefined)
  const { flags, count } = useCoreIdeaTimeline(isDesktop, isReducedMotion, from)

  const frameRef = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState(1)
  // Layout effect: measured before the first paint, so the stage never flashes at full size.
  useLayoutEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    // Zoom to the width of the parent and to the height of the screen, so the whole scene and its
    // tabs fit in one view. clientHeight is the viewport with the browser bars showing, so it does
    // not jump as they hide on scroll.
    const measure = () => {
      const { width, height } = STAGE[isDesktop ? "desktop" : "phone"]
      const byWidth = frame.clientWidth / width
      const byHeight = (document.documentElement.clientHeight - TABS_HEIGHT) / height
      setFit(Math.min(byWidth, byHeight, isDesktop ? MAX_DESKTOP_FIT : MAX_PHONE_FIT))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(frame)
    return () => observer.disconnect()
  }, [isDesktop])

  const text = (key: Text) => t(`landing.animation.${key}`)
  const has = (flag: string) => flags.has(flag)
  const stateClasses = [...flags].map((flag) => `ci-${flag}`)
  const step = STEPS.find((n) => has(`n${n}`)) ?? 0

  const ringItems = (
    <SeatRing
      flags={flags}
      count={count}
    />
  )

  const form = (
    <div className="ci-form">
      <FormCard
        n={1}
        title={t("landing.animation.formRole")}
        picked={t("roles.accountant")}
        suggestions={[t("roles.accountant"), t("roles.tech-recruiter")]}
      />
      <FormCard
        n={2}
        title={t("landing.animation.formTeach")}
        picked={t("tags.excel")}
        suggestions={[t("tags.excel"), t("tags.copywriting"), t("tags.sql")]}
      />
      <FormCard
        n={3}
        title={t("landing.animation.formLearn")}
        picked={t("tags.python")}
        suggestions={[t("tags.python"), t("tags.statistics"), t("tags.docker")]}
      />
    </div>
  )

  const tray = <Tray />

  // The ending: the five regroup into the logo's cluster and this appears under them.
  const brand = (
    <div
      aria-hidden="true"
      className="ci-brand"
    >
      <Wordmark className="text-[length:var(--ci-wordmark)] leading-none" />
    </div>
  )

  return (
    <div
      className={cn("ci", isDesktop ? "ci-d" : "ci-m", className)}
      style={{ "--fit": fit } as CSSProperties}
    >
      {/* The framed card of Figma A1 / M1. The stage is zoomed to fit inside it. */}
      <div
        ref={frameRef}
        className="overflow-hidden rounded-2xl border border-border bg-stage"
      >
        <div
          role="img"
          aria-label={text("ariaLabel")}
          className={cn("ci-stage", stateClasses)}
        >
          {isDesktop ? (
            <>
              <div className="ci-card">
                <div className="ci-guide" />
                {ringItems}
                {form}
                {tray}
              </div>
              {brand}
              <svg
                aria-hidden="true"
                className="ci-cursor"
                viewBox="0 0 22 22"
              >
                <path
                  d="M2 1.5L2 17L6.2 13.2L9 19.5L11.6 18.3L8.8 12.2L14.5 12L2 1.5Z"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>
            </>
          ) : (
            <>
              <div className="ci-ring">
                <div className="ci-guide" />
                {ringItems}
              </div>
              {form}
              {tray}
              {brand}
            </>
          )}
        </div>
      </div>
      <div className="mx-auto mt-4 w-full md:mt-6">
        <StepTabs
          step={step}
          isDesktop={isDesktop}
          onPick={(n) => setFrom({ at: stepStart(n, isDesktop, isReducedMotion) })}
        />
      </div>
    </div>
  )
}
