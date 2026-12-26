import { createFileRoute } from "@tanstack/react-router"

import { requireAdmin } from "@/app/requireAdmin"

import { EditVenuePage } from "@/features/venue/components/admin/EditVenuePage"

export const Route = createFileRoute("/_ProtectedPages/admin_/venues/$id")({
  loader: requireAdmin,
  component: EditVenueRoute,
})

function EditVenueRoute() {
  const { id } = Route.useParams()

  return (
    <EditVenuePage
      key={id}
      venueId={id}
    />
  )
}
