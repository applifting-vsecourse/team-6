import { useCallback } from "react"
import { skipToken, useQuery, useQueryClient } from "@tanstack/react-query"

import { kvintetKeys } from "@/features/kvintet/api/kvintetKeys"

/**
 * The title of the kvintet you just left, for the notice on Home. It lives in the query cache,
 * not in the URL or a page's own state, so it survives the move from the kvintet page to Home
 * and is gone after a reload.
 */
export function useLeftKvintet() {
  const queryClient = useQueryClient()
  const { data } = useQuery<string | null>({
    queryKey: kvintetKeys.left(),
    // Nothing to fetch: only `remember` and `clear` below write it.
    queryFn: skipToken,
    initialData: null,
    staleTime: Infinity,
  })
  // Stable, so a page can clear it from an effect that runs once.
  const remember = useCallback(
    (title: string) => queryClient.setQueryData(kvintetKeys.left(), title),
    [queryClient],
  )
  const clear = useCallback(() => queryClient.setQueryData(kvintetKeys.left(), null), [queryClient])

  return { title: data, remember, clear }
}
