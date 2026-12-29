import { useMemo, useState, type ComponentType } from "react"
import { useNavigate } from "@tanstack/react-router"
import { happy } from "blobatar/expression"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { getErrorMessage } from "@/lib/errorMessage"
import type { ReferenceTag } from "@/lib/reference"
import { useDebouncedValue } from "@/lib/useDebouncedValue"
import { useMediaQuery } from "@/lib/useMediaQuery"
import { cn } from "@/lib/utils"

import { useSaveProfile, type ProfileResponse } from "@/features/profile/api/profileApi"
import { OnboardingAnswers } from "@/features/profile/components/onboarding/OnboardingAnswers"
import { OnboardingFrame } from "@/features/profile/components/onboarding/OnboardingFrame"
import {
  draftFromProfile,
  hasProblem,
  payloadFor,
  previewInputOf,
  type OnboardingDraft,
  type PreviewAnswers,
} from "@/features/profile/lib/onboardingDraft"
import {
  LAST_ONBOARDING_PAGE,
  nextPage,
  PAGE_FOR_MISSING_FIELD,
  previousPage,
  type OnboardingPageId,
} from "@/features/profile/lib/onboardingPages"
import type { OnboardingOrigin } from "@/features/profile/lib/onboardingSearch"

// Long enough that typing or dragging the radius asks once, not on every step.
const PREVIEW_DEBOUNCE_MS = 500

export type LivePreviewProps = {
  answers: PreviewAnswers
  variant: "panel" | "pill"
  /** The page asks about interests (or sums them up). */
  isAboutInterests: boolean
}

export type OnboardingFlowProps = {
  /** What fits the answers so far. It is another feature's, so the route hands it in. */
  LivePreview?: ComponentType<LivePreviewProps>
  userId?: string
  /** The person's avatar seed: username, id when there is none. Never the e-mail. */
  seed?: string
  /** The page lives in the URL (the header shows its step too), so the route owns it. */
  page: OnboardingPageId
  /** Came from the profile or the kvintet: this one page is edited, then the person returns there. */
  from?: OnboardingOrigin
  onPageChange: (page: OnboardingPageId) => void
}

const RETURN_TO = {
  profile: { to: ROUTES.profile, label: "onboarding.backToProfile" },
  kvintet: { to: ROUTES.kvintet, label: "onboarding.backToKvintet" },
} as const

/** Pages that only have a question when the required answer is there; the others can be left empty. */
const PAGES_WITH_ERROR = ["role", "days", "time", "place", "frequency", "note"] as const

type PageWithError = (typeof PAGES_WITH_ERROR)[number]

const hasErrorText = (page: OnboardingPageId): page is PageWithError =>
  (PAGES_WITH_ERROR as readonly string[]).includes(page)

// The API client puts the server's `{ code }` body on `error.data` (see `lib/api-client.ts`).
const serverCodeOf = (error: unknown) => (error as { data?: { code?: unknown } } | null)?.data?.code

type OnboardingFlowPagesProps = OnboardingFlowProps & {
  profile: ProfileResponse
  allTags: ReferenceTag[]
  categories: { slug: string }[]
}

export function OnboardingFlowPages({
  userId,
  seed,
  page,
  from,
  onPageChange,
  LivePreview,
  profile,
  allTags,
  categories,
}: OnboardingFlowPagesProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const saveProfile = useSaveProfile(userId)
  const returnTo = from && RETURN_TO[from]

  // The draft starts as the saved profile, and each Continue saves the page's answers.
  const [draft, setDraft] = useState<OnboardingDraft>(() => draftFromProfile(profile))
  // The page that shows its error, and a counter the avatar shakes its head to.
  const [errorPage, setErrorPage] = useState<OnboardingPageId | null>(null)
  const [shakeKey, setShakeKey] = useState(0)
  const [saveError, setSaveError] = useState<string | null>(null)

  // The preview is for someone still going through onboarding, not for editing one answer from the
  // profile. Decided once: the last Continue finishes the onboarding while this is still on screen.
  const [isNewcomer] = useState(() => !profile?.onboardingCompletedAt)
  const Preview = isNewcomer && !from ? LivePreview : undefined
  const isWide = useMediaQuery("(min-width: 64rem)")
  const settledDraft = useDebouncedValue(draft, PREVIEW_DEBOUNCE_MS)
  const answers = useMemo(() => previewInputOf(settledDraft), [settledDraft])
  const isAboutInterests = page === "interests" || page === "summary"

  const showError = (target: OnboardingPageId) => {
    setErrorPage(target)
    setShakeKey((key) => key + 1)
  }

  const goTo = (target: OnboardingPageId) => {
    setErrorPage(null)
    setSaveError(null)
    onPageChange(target)
  }

  const handleContinue = async () => {
    if (hasProblem(page, draft)) {
      showError(page)
      return
    }

    setSaveError(null)
    const payload = payloadFor(page, draft)
    if (payload) {
      try {
        await saveProfile.mutateAsync(payload)
      } catch (error) {
        // The server found a required answer missing (say, a profile edited elsewhere): take the
        // person to that question, showing what is missing.
        const code = serverCodeOf(error)
        const missing = typeof code === "string" ? PAGE_FOR_MISSING_FIELD[code] : undefined
        if (missing) {
          onPageChange(missing)
          showError(missing)
        } else {
          setSaveError(getErrorMessage(error))
        }
        return
      }
    }

    if (returnTo) {
      await navigate({ to: returnTo.to })
      return
    }

    const next = nextPage(page)
    if (next) goTo(next)
    else await navigate({ to: ROUTES.overview })
  }

  const previous = previousPage(page)
  const error =
    errorPage === page && hasErrorText(page)
      ? {
          hint: t(`onboarding.guide.${page}.error`),
          problem: t(`onboarding.guide.${page}.problem`),
        }
      : null

  // Until a place is picked there is no pin to drag, so the map's hint says what to do first.
  const hint =
    page === "place" && draft.latitude === null
      ? t("onboarding.guide.place.hintBeforePick")
      : t(`onboarding.guide.${page}.hint`)

  const continueLabel = returnTo
    ? t("onboarding.saveAndReturn")
    : page === "summary"
      ? t("onboarding.summary.next")
      : page === LAST_ONBOARDING_PAGE
        ? t("common.finish")
        : t("common.continue")

  // One tree for both widths, so turning a tablet does not remount the answers.
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-160",
        Preview &&
          "lg:grid lg:max-w-278 lg:grid-cols-[minmax(0,40rem)_minmax(0,25rem)] lg:justify-between lg:gap-12",
      )}
    >
      <OnboardingFrame
        page={page}
        seed={seed}
        title={t(`onboarding.guide.${page}.title`)}
        hint={hint}
        error={error}
        saveError={saveError}
        expression={page === "summary" ? happy : undefined}
        shakeKey={shakeKey}
        onBack={
          returnTo
            ? () => void navigate({ to: returnTo.to })
            : previous
              ? () => goTo(previous)
              : undefined
        }
        backLabel={returnTo ? t(returnTo.label) : undefined}
        onContinue={() => void handleContinue()}
        continueLabel={continueLabel}
        isSaving={saveProfile.isPending}
        pill={
          Preview && !isWide ? (
            <Preview
              variant="pill"
              answers={answers}
              isAboutInterests={isAboutInterests}
            />
          ) : undefined
        }
      >
        <OnboardingAnswers
          key={page}
          page={page}
          draft={draft}
          onChange={(patch) => {
            setDraft((current) => ({ ...current, ...patch }))
            // The person is answering: the error has done its job.
            if (errorPage === page) setErrorPage(null)
          }}
          allTags={allTags}
          categories={categories}
          onEdit={goTo}
        />
      </OnboardingFrame>
      {Preview && isWide ? (
        <div className="sticky top-24 self-start">
          <Preview
            variant="panel"
            answers={answers}
            isAboutInterests={isAboutInterests}
          />
        </div>
      ) : null}
    </div>
  )
}
