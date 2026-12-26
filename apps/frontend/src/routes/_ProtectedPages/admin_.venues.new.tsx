import { createFileRoute } from "@tanstack/react-router"

import { requireAdmin } from "@/app/requireAdmin"

import { AddVenuePage } from "@/features/venue/components/admin/AddVenuePage"

// `admin_`: a page of its own, not nested inside the overview.
export const Route = createFileRoute("/_ProtectedPages/admin_/venues/new")({
  loader: requireAdmin,
  component: AddVenuePage,
})
