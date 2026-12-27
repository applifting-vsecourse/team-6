import { useQuery } from "@tanstack/react-query"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/errorMessage"
import { referenceQueryOptions } from "@/lib/reference"

import { profileQueryOptions } from "@/features/profile/api/profileApi"
import {
  OnboardingFlowPages,
  type OnboardingFlowProps,
} from "@/features/profile/components/onboarding/OnboardingFlowPages"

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
