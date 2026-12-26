import { useState } from "react"
import { useNavigate } from "@tanstack/react-router"
import { useTranslation } from "react-i18next"

import { ROUTES } from "@/app/routes"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

import { useVenueAction } from "@/features/venue/hooks/useAdminVenues"

type EndPartnershipProps = { venueId: string; venueName: string }

export function EndPartnership({ venueId, venueName }: EndPartnershipProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const action = useVenueAction()
  const [isOpen, setIsOpen] = useState(false)

  const end = () =>
    action.mutate(
      { id: venueId, action: "end" },
      { onSuccess: () => void navigate({ to: ROUTES.admin }) },
    )

  return (
    <section className="flex flex-col items-start gap-3 rounded-xl border border-destructive bg-card p-4 md:p-6">
      <h2 className="text-h3 font-semibold text-destructive">{t("venue.end.title")}</h2>
      <p className="text-small text-muted-foreground">{t("venue.end.text", { name: venueName })}</p>
      <Button
        type="button"
        variant="destructive"
        disabled={action.isPending}
        onClick={() => setIsOpen(true)}
      >
        {t("venue.end.title")}
      </Button>
      <AlertDialog
        open={isOpen}
        onOpenChange={setIsOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("venue.end.confirmTitle", { name: venueName })}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("venue.end.text", { name: venueName })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("venue.admin.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={end}
            >
              {t("venue.end.title")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
