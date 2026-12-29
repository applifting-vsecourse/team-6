import { createFileRoute } from "@tanstack/react-router"

import { requireOnboarded } from "@/app/requireOnboarded"

import { useSession } from "@/features/auth/hooks/useSession"
import { useMyKvintet } from "@/features/kvintet/hooks/useMyKvintet"
import { DiscountPage } from "@/features/venue/components/DiscountPage"

export const Route = createFileRoute("/_ProtectedPages/kvintet/discount")({
  // 0 is no place's id: the page then says it does not exist.
  validateSearch: (search: Record<string, unknown>): { place: number; from?: "chat" } => ({
    place: Number(search.place) || 0,
    ...(search.from === "chat" && { from: "chat" }),
  }),
  beforeLoad: requireOnboarded,
  component: DiscountRoute,
})

function DiscountRoute() {
  const { place, from } = Route.useSearch()
  const { user } = useSession()
  const kvintet = useMyKvintet().data

  return (
    <DiscountPage
      placeId={place}
      from={from}
      holder={
        user && kvintet
          ? { name: user.name, seed: user.username ?? user.id, kvintetTitle: kvintet.title }
          : null
      }
    />
  )
}
