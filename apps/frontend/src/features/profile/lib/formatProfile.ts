import type { TFunction } from "i18next"

import type { ProfileResponse } from "@/features/profile/api/profileApi"

type Profile = ProfileResponse | undefined

/** The days, times and place as separate values: each has its own page, so its own Edit. */
export const formatDays = (profile: Profile, t: TFunction) => {
  if (profile?.weekdays && profile.weekends) return t("profile.when.allDays")
  if (profile?.weekdays) return t("onboarding.days.weekdays")
  if (profile?.weekends) return t("onboarding.days.weekends")
  return ""
}

export const formatTimes = (profile: Profile, t: TFunction) =>
  [
    profile?.mornings && t("onboarding.time.mornings"),
    profile?.afternoons && t("onboarding.time.afternoons"),
    profile?.evenings && t("onboarding.time.evenings"),
  ]
    .filter(Boolean)
    .join(", ")

// Onboarding stores only the radius, so the city name is often missing.
export const formatPlace = (profile: Profile, t: TFunction) =>
  [
    profile?.cityName,
    profile?.radiusKm && profile.radiusKm > 0
      ? t("profile.withinRadius", { count: profile.radiusKm })
      : "",
  ]
    .filter(Boolean)
    .join(", ")

const EXPECTATION_LABELS = {
  learn_new: "onboarding.expectations.learn",
  share_knowledge: "onboarding.expectations.share",
  meet_people: "onboarding.expectations.meet",
  solve_problem: "onboarding.expectations.solve",
} as const

export const formatExpectations = (profile: Profile, t: TFunction) =>
  (profile?.expectations ?? [])
    .map((id) =>
      id in EXPECTATION_LABELS ? t(EXPECTATION_LABELS[id as keyof typeof EXPECTATION_LABELS]) : id,
    )
    .join(" · ")

export const formatFrequency = (profile: Profile, t: TFunction) =>
  profile?.meetingFrequency
    ? t(
        `onboarding.frequency.${profile.meetingFrequency.toLowerCase()}` as "onboarding.frequency.weekly",
      )
    : ""
