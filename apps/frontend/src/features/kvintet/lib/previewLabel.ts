import type { TFunction } from "i18next"

import type { KvintetPreview } from "@/features/kvintet/api/kvintetPreviewQueryOptions"

/** The words after the preview's number (and instead of it when there is nothing to count). */
export function previewLabel(
  t: TFunction,
  preview: KvintetPreview,
  isAboutInterests = false,
): string {
  const { count } = preview
  if (count === 0) return t("onboarding.preview.none")
  // Nothing fits closely: the count is of everything open, so it must not claim a fit.
  if (preview.fallback) return t("onboarding.preview.open", { count })
  return t(isAboutInterests ? "onboarding.preview.fitInterests" : "onboarding.preview.fit", {
    count,
  })
}
