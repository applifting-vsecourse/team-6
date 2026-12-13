import { useMemo, useState, type ComponentType } from "react"
import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { happy } from "blobatar/expression"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/errorMessage"
import { referenceQueryOptions, type ReferenceTag } from "@/lib/reference"
import { useDebouncedValue } from "@/lib/useDebouncedValue"
import { useMediaQuery } from "@/lib/useMediaQuery"
import { cn } from "@/lib/utils"

import {
  profileQueryOptions,
  useSaveProfile,
  type ProfileResponse,
} from "@/features/profile/api/profileApi"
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

// Long enough that typing or dragging the radius asks once, not on every step.
const PREVIEW_DEBOUNCE_MS = 500

export type LivePreviewProps = {
  answers: PreviewAnswers
  variant: "panel" | "pill"
  /** The page asks about interests (or sums them up). */
  isAboutInterests: boolean
}

type OnboardingFlowProps = {
  /** What fits the answers so far. It is another feature's, so the route hands it in. */
  LivePreview?: ComponentType<LivePreviewProps>
  userId?: string
  /** The person's avatar seed: username, id when there is none. Never the e-mail. */
  seed?: string
  /** The page lives in the URL (the header shows its step too), so the route owns it. */
  page: OnboardingPageId
  /** Came from the profile's "Edit": this one page is edited, then the person returns there. */
  from?: "profile"
  onPageChange: (page: OnboardingPageId) => void
}

/** Pages that only have a question when the required answer is there; the others can be left empty. */
const PAGES_WITH_ERROR = ["role", "days", "time", "place", "frequency", "note"] as const
type PageWithError = (typeof PAGES_WITH_ERROR)[number]
const hasErrorText = (page: OnboardingPageId): page is PageWithError =>
  (PAGES_WITH_ERROR as readonly string[]).includes(page)

// The API client puts the server's `{ code }` body on `error.data` (see `lib/api-client.ts`).
const serverCodeOf = (error: unknown) => (error as { data?: { code?: unknown } } | null)?.data?.code

export function OnboardingFlow({
  userId,
  seed,
  page,
  from,
  onPageChange,
  LivePreview,
}: OnboardingFlowProps) {
  const referenceQuery = useQuery(referenceQueryOptions())
  const profileQuery = useQuery(profileQueryOptions(userId))

  if (referenceQuery.isLoading || profileQuery.isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-160 flex-col gap-6 py-8">
        <Skeleton className="h-2 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    )
  }

  if (referenceQuery.isError || profileQuery.isError) {
    return (
      <Alert
        variant="destructive"
        className="mx-auto my-8 max-w-160"
      >
        <AlertDescription>
          {getErrorMessage(referenceQuery.error ?? profileQuery.error)}
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <OnboardingFlowPages
      userId={userId}
      seed={seed}
      page={page}
      from={from}
      onPageChange={onPageChange}
      LivePreview={LivePreview}
      profile={profileQuery.data ?? null}
      allTags={referenceQuery.data?.tags ?? []}
      categories={referenceQuery.data?.categories ?? []}
    />
  )
}

type OnboardingFlowPagesProps = OnboardingFlowProps & {
  profile: ProfileResponse
  allTags: ReferenceTag[]
  categories: { slug: string }[]
}

function OnboardingFlowPages({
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

  // The draft starts as the saved profile, and each Continue saves the page's answers.
  const [draft, setDraft] = useState<OnboardingDraft>(() => draftFromProfile(profile))
  // The page that shows its error, and a counter the avatar shakes its head to.
  const [errorPage, setErrorPage] = useState<OnboardingPageId | null>(null)
  const [shakeKey, setShakeKey] = useState(0)
  const [saveError, setSaveError] = useState<string | null>(null)

  // The preview is for someone still going through onboarding, not for editing one answer from the
  // profile. Decided once: the last Continue finishes the onboarding while this is still on screen.
  const [isNewcomer] = useState(() => !profile?.onboardingCompletedAt)
  const Preview = isNewcomer && from !== "profile" ? LivePreview : undefined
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

    if (from === "profile") {
      await navigate({ to: ROUTES.profile })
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

  const continueLabel =
    from === "profile"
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
          from === "profile"
            ? () => void navigate({ to: ROUTES.profile })
            : previous
              ? () => goTo(previous)
              : undefined
        }
        backLabel={from === "profile" ? t("onboarding.backToProfile") : undefined}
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
