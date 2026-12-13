import { useQuery } from "@tanstack/react-query"

import {
  kvintetPreviewQueryOptions,
  type KvintetPreviewInput,
} from "@/features/kvintet/api/kvintetPreviewQueryOptions"
import { LivePreviewPanel } from "@/features/kvintet/components/preview/LivePreviewPanel"
import { PreviewPill } from "@/features/kvintet/components/preview/PreviewPill"

type OnboardingKvintetPreviewProps = {
  /** The onboarding answers so far; pass them already settled, every change is a request. */
  answers: KvintetPreviewInput
  /** A panel beside the questions, or the phone's pill under them. */
  variant: "panel" | "pill"
  isAboutInterests: boolean
}

/** The kvintets that fit the answers so far. The onboarding route puts it into the onboarding. */
export function OnboardingKvintetPreview({
  answers,
  variant,
  isAboutInterests,
}: OnboardingKvintetPreviewProps) {
  const preview = useQuery(kvintetPreviewQueryOptions(answers))

  return variant === "panel" ? (
    <LivePreviewPanel
      preview={preview}
      isAboutInterests={isAboutInterests}
    />
  ) : (
    <PreviewPill preview={preview} />
  )
}
