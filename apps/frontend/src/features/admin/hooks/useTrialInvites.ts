import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"

import { getErrorMessage } from "@/lib/errorMessage"

import {
  createTrialInvite,
  expireTrialInvite,
  trialInviteKeys,
} from "@/features/admin/api/trialInvitesApi"

export function useCreateTrialInvite() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createTrialInvite,
    onSettled: () => queryClient.invalidateQueries({ queryKey: trialInviteKeys.list() }),
  })
}

export function useExpireTrialInvite() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: expireTrialInvite,
    onSuccess: () => toast.success(t("admin.invites.expired")),
    onError: (error) => toast.error(getErrorMessage(error)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: trialInviteKeys.list() }),
  })
}
