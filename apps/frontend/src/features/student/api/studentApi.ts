import { queryOptions } from "@tanstack/react-query"
import { z } from "zod"

import { api } from "@/lib/api-client"

export const studentStatusSchema = z.object({
  status: z.enum(["none", "verified", "expired"]),
  domain: z.string().nullable(),
  verifiedUntil: z.string().nullable(),
})

export type StudentStatus = z.infer<typeof studentStatusSchema>

export const studentKeys = {
  status: () => ["student", "status"] as const,
}

export const studentStatusQueryOptions = () =>
  queryOptions({
    queryKey: studentKeys.status(),
    queryFn: async (): Promise<StudentStatus> =>
      studentStatusSchema.parse(await api.get("me/student").json()),
  })

export async function requestStudentCode(email: string): Promise<void> {
  await api.post("me/student/email", { json: { email } })
}

export async function confirmStudentCode(code: string): Promise<StudentStatus> {
  return studentStatusSchema.parse(
    await api.post("me/student/email/confirm", { json: { code } }).json(),
  )
}
