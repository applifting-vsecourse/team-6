import { createFileRoute } from "@tanstack/react-router"

import { requireOnboarded } from "@/app/requireOnboarded"

import { useSession } from "@/features/auth/hooks/useSession"
import { KvintetBeginsPage } from "@/features/kvintet/components/KvintetBeginsPage"

export const Route = createFileRoute("/_ProtectedPages/kvintet/begins")({
  beforeLoad: requireOnboarded,
  component: KvintetBeginsRoute,
})

function KvintetBeginsRoute() {
  const { user } = useSession()
  return <KvintetBeginsPage ownSeed={user?.username ?? user?.id ?? ""} />
}
