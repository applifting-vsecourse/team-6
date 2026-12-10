import { z } from "zod"

import { api } from "@/lib/api-client"

const deletedSchema = z.object({ success: z.boolean() })

export async function deleteAccount() {
  return deletedSchema.parse(await api.delete("me").json<unknown>())
}
