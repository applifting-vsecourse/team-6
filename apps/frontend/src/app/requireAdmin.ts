import type { QueryClient } from "@tanstack/react-query"
import { notFound } from "@tanstack/react-router"

import { authSessionQueryOptions } from "@/features/auth/api/authSessionQueryOptions"

// Loader of every admin page. Non-admins get the 404 page: the section does not exist for them.
export const requireAdmin = async ({ context }: { context: { queryClient: QueryClient } }) => {
  const session = await context.queryClient.ensureQueryData(authSessionQueryOptions())
  if (session?.user.role !== "admin") throw notFound()
}
