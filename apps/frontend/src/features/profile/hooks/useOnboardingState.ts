import { useQuery } from "@tanstack/react-query"

import { profileQueryOptions } from "@/features/profile/api/profileApi"

/** Whether the person has finished onboarding; nobody signed in is not asked about. */
export function useOnboardingState(userId: string | undefined) {
  const { data, isLoading, isError } = useQuery({
    ...profileQueryOptions(userId),
    enabled: Boolean(userId),
  })
  return { isOnboarded: Boolean(data?.onboardingCompletedAt), isLoading, isError }
}
