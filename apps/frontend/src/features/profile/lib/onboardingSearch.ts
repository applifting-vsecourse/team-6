import { z } from "zod"

import { FIRST_ONBOARDING_PAGE, ONBOARDING_PAGE_IDS } from "@/features/profile/lib/onboardingPages"

// The page lives in the URL so Back and a reload keep it, and the header can show its step.
// Anything that is not a page (or missing) starts at the first one.
export const onboardingSearchSchema = z.object({
  page: z.enum(ONBOARDING_PAGE_IDS).default(FIRST_ONBOARDING_PAGE).catch(FIRST_ONBOARDING_PAGE),
  // Set by the profile's "Edit" and the kvintet's "Set my location": that one page is edited, then
  // the person goes back where they came from.
  from: z.enum(["profile", "kvintet"]).optional().catch(undefined),
})

export type OnboardingOrigin = z.infer<typeof onboardingSearchSchema>["from"]
