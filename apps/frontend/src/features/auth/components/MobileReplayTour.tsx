import { Sparkles } from "lucide-react"
import { useTranslation } from "react-i18next"

import { useMascotContext } from "@/components/Mascot/MascotContext"
import { Button } from "@/components/ui/button"
import { SheetClose } from "@/components/ui/sheet"

import { useSession } from "@/features/auth/hooks/useSession"

/** The desktop user menu's "Replay the tour", for the phone; signed in only. */
export function MobileReplayTour() {
  const { t } = useTranslation()
  const { user } = useSession()
  const replayTour = useMascotContext()?.replayTour

  if (!user || !replayTour) return null

  return (
    <SheetClose asChild>
      <Button
        variant="outline"
        onClick={replayTour}
      >
        <Sparkles className="size-4" />
        {t("tour.replay")}
      </Button>
    </SheetClose>
  )
}
