import { useQuery, useQueryClient } from "@tanstack/react-query"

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
    enabled: false,
    initialData: null,
    staleTime: Infinity,
  })
  const set = (title: string | null) => queryClient.setQueryData(kvintetKeys.left(), title)

  return { title: data, remember: (title: string) => set(title), clear: () => set(null) }
}
