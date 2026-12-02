import { useEffect, useRef, useState, type ReactNode } from "react"
import type { Expression } from "blobatar/expression"
import { ArrowLeft } from "lucide-react"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { useIsKeyboardOpen } from "@/lib/useVisualViewportVars"
import { cn } from "@/lib/utils"

import { GuideAvatar } from "@/features/profile/components/onboarding/GuideAvatar"
import { OnboardingProgress } from "@/features/profile/components/onboarding/OnboardingProgress"
import type { OnboardingPageId } from "@/features/profile/lib/onboardingPages"

type OnboardingFrameProps = {
  page: OnboardingPageId
  /** The person's avatar seed. */
  seed?: string
  /** The question, in the avatar's bubble. */
  title: string
  /** What to know about it, under the question. */
  hint: string
  /** When the answer is missing: replaces the hint, in red, and next to Continue. Never a red frame. */
  error?: { hint: string; problem: string } | null
  expression?: Expression
  /** Changes whenever the avatar should shake its head once (an error was just shown). */
  shakeKey?: number
  /** Not on the first page. */
  onBack?: () => void
  /** Replaces "Back" when it leads somewhere other than the previous page. */
  backLabel?: string
  onContinue: () => void
  continueLabel: string
  isSaving?: boolean
  /** A red sentence next to Continue that is not about the answer, e.g. saving failed. */
  saveError?: string | null
  /** The phone's live preview: with it, Back / Continue and the pill stay at the bottom. */
  pill?: ReactNode
  children: ReactNode
}

// The header is 3.5rem tall below `md`; the guide sticks right under it.
const HEADER_HEIGHT_PX = 56

/** True once the guide has scrolled up to the header and is stuck there. */
function useIsStuck() {
  const sentinelRef = useRef<HTMLDivElement>(null)
  const [isStuck, setIsStuck] = useState(false)

  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(
      ([entry]) =>
        setIsStuck(Boolean(entry && !entry.isIntersecting && entry.boundingClientRect.top < 0)),
      { rootMargin: `-${HEADER_HEIGHT_PX}px 0px 0px 0px` },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [])

  return { sentinelRef, isStuck }
}

/** True while the answers reach under the bottom bar: only then does it need a backdrop. */
function useIsOverAnswers() {
  const answersRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const [isOver, setIsOver] = useState(false)

  useEffect(() => {
    const answers = answersRef.current
    const bar = barRef.current
    if (!answers || !bar) return
    const check = () =>
      setIsOver(answers.getBoundingClientRect().bottom > bar.getBoundingClientRect().top)
    check()
    window.addEventListener("scroll", check, { passive: true })
    window.addEventListener("resize", check)
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(check)
    observer?.observe(answers)
    return () => {
      window.removeEventListener("scroll", check)
      window.removeEventListener("resize", check)
      observer?.disconnect()
    }
  }, [])

  return { answersRef, barRef, isOver }
}

/**
 * One page of the onboarding (Figma #126): progress, the avatar with its question in a bubble, the
 * answers right below, and Back / Continue under them. It is a form, so Enter continues.
 */
export function OnboardingFrame({
  page,
  seed,
  title,
  hint,
  error,
  expression,
  shakeKey,
  onBack,
  backLabel,
  onContinue,
  continueLabel,
  isSaving = false,
  saveError,
  pill,
  children,
}: OnboardingFrameProps) {
  const { t } = useTranslation()
  const problem = saveError ?? error?.problem
  const { sentinelRef, isStuck } = useIsStuck()
  const isTyping = useIsKeyboardOpen()
  const { answersRef, barRef, isOver } = useIsOverAnswers()
  // A short phone (320 x 568) has no room to spare around what sticks: the map must fit above it.
  const tightClass = pill ? "[@media(max-height:36rem)]:pt-1" : undefined

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        onContinue()
      }}
      className={cn(
        "flex flex-col gap-5 md:gap-7",
        // As tall as the screen under the header, so the pill can sit at its bottom (Figma M3d).
        pill && !isTyping && "min-h-[calc(100svh-6.5rem)] md:min-h-[calc(100svh-10.5rem)]",
      )}
    >
      <OnboardingProgress page={page} />

      {/* Marks where the guide starts sticking, so a phone can shrink the bubble once it does. */}
      <div
        ref={sentinelRef}
        aria-hidden
        className="-mb-5 h-px md:-mb-7"
      />

      {/* Sticky: on a long page (many topics, the map) the question and its avatar stay in view
        under the header while the answers scroll. The background keeps them readable over what
        passes behind, and the negative margin gives the padding back so nothing shifts. On a
        phone the stuck bubble keeps only the title, to cover as little of the answers as
        possible; a missing answer's red hint stays, as the bubble is the only place that says so. */}
      <div
        className={cn(
          "top-14 z-30 -my-2 flex items-start gap-3 bg-background py-2 md:top-16 md:gap-4.5",
          // With the pill under the answers the page scrolls further, and a stuck question would
          // then sit on the field being typed in. Unsticking moves nothing: it keeps its place.
          pill && isTyping ? "static" : "sticky",
        )}
      >
        <GuideAvatar
          seed={seed}
          expression={expression}
          shakeKey={shakeKey}
        />
        <div
          role="status"
          className="relative flex min-w-0 flex-1 flex-col gap-1.5 rounded-[20px] bg-card px-4 py-3.5 md:px-6 md:py-5"
        >
          <span
            aria-hidden
            className="absolute top-4.5 -left-2 size-4 rotate-45 bg-card md:top-8"
          />
          <h1 className="text-h3 font-semibold text-foreground md:text-h2">{title}</h1>
          <p
            className={cn(
              "text-compact",
              error ? "text-destructive" : "text-muted-foreground",
              isStuck && !error && "max-md:hidden",
            )}
          >
            {error?.hint ?? hint}
          </p>
        </div>
      </div>

      <div
        ref={answersRef}
        className="flex flex-col gap-3 md:gap-3.5"
      >
        {children}
      </div>

      {/* A phone has no room beside the buttons: Back and Continue share the row (Continue takes the
        rest), the note under the profile is left out, and an error is told by the bubble alone.
        A failed save is still said, on a line of its own above them. */}
      {/* With the pill, both stick to the bottom of the screen and the answers scroll above them;
        while someone types they go back into the page, which leaves the little room to the field.
        The wrapper fills a short page, so the buttons follow the answers and the pill ends it.
        Its backdrop is there only while answers pass under it, and spans the whole screen: a box
        of its own width would cut a frame out of the shapes in the page's corners. */}
      <div
        ref={barRef}
        className={cn(
          pill ? "z-30 -mb-7 flex flex-1 flex-col md:-mb-14" : "contents",
          pill && !isTyping && "sticky bottom-0",
          pill &&
            isOver &&
            "before:absolute before:inset-y-0 before:left-1/2 before:-z-10 before:w-screen before:-translate-x-1/2 before:border-t before:border-border before:bg-background",
        )}
      >
        <div className={cn("flex flex-wrap items-center gap-3 pt-2 md:flex-nowrap", tightClass)}>
          {onBack ? (
            <Button
              type="button"
              variant="outline"
              onClick={onBack}
              className="bg-card"
            >
              <ArrowLeft />
              {backLabel ?? t("common.back")}
            </Button>
          ) : null}
          <p
            role={problem ? "alert" : undefined}
            className={cn(
              "min-w-0 text-small",
              problem ? "text-destructive" : "text-muted-foreground",
              saveError
                ? "order-first basis-full md:order-none md:flex-1 md:basis-auto"
                : "hidden md:block md:flex-1",
            )}
          >
            {problem ?? t("onboarding.footer")}
          </p>
          <Button
            type="submit"
            disabled={isSaving}
            className="min-w-0 flex-1 md:flex-none"
          >
            {isSaving ? t("common.saving") : continueLabel}
          </Button>
        </div>
        {pill ? (
          <div
            className={cn(
              "mt-auto pt-2 pb-4",
              "[@media(max-height:36rem)]:pt-1.5 [@media(max-height:36rem)]:pb-1.5",
            )}
          >
            {pill}
          </div>
        ) : null}
      </div>
    </form>
  )
}
