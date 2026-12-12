import { useMutation, useQueryClient } from "@tanstack/react-query"

import {
  confirmStudentCode,
  requestStudentCode,
  studentKeys,
} from "@/features/student/api/studentApi"

export function useRequestStudentCode() {
  return useMutation({ mutationFn: requestStudentCode })
}

export function useConfirmStudentCode() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: confirmStudentCode,
    onSuccess: (status) => {
      queryClient.setQueryData(studentKeys.status(), status)
    },
  })
}
