import { Link } from "@tanstack/react-router"

import { type ROUTES } from "@/app/routes"
import { Button } from "@/components/ui/button"

/** The card's button where there is no details view to open. */
export function CardLink({
  to,
  label,
}: {
  to: typeof ROUTES.signup | typeof ROUTES.overview
  label: string
}) {
  return (
    <Button
      asChild
      variant="outline"
      className="mt-auto w-full"
    >
      <Link to={to}>{label}</Link>
    </Button>
  )
}
