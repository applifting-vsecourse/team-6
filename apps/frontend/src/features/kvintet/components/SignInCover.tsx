import { useTranslation } from "react-i18next"

import { KvintetCover } from "@/features/kvintet/components/KvintetCover"

// Grey faces that belong to nobody: a signed-out visitor sees no member.
const SEATED = [1, 2, 3].map((seat) => ({ seed: `sign-in-seat-${seat}`, anonymous: true }))

/** The picture beside the desktop sign-in form: a kvintet with two free seats (Figma A3). */
export function SignInCover() {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-5">
      <KvintetCover
        cover="software-development"
        members={SEATED}
        motion="always"
        className="aspect-32/19 w-full"
      />
      <div className="flex flex-col gap-1.5">
        <h2 className="text-h2 font-semibold">{t("auth.cover.title")}</h2>
        <p className="text-compact text-muted-foreground">{t("auth.cover.description")}</p>
      </div>
    </div>
  )
}
