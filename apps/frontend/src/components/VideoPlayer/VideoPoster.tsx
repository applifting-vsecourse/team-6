import type { ReactNode } from "react"
import { Play } from "lucide-react"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"

import { clock } from "./clock"

// Text on the poster sits on a dark scrim in both themes, so it is white in both.
const CHIP =
  "rounded-full bg-overlay/55 px-2.5 py-1 font-mono text-meta tracking-meta text-white uppercase"

type VideoPosterProps = {
  title: string
  subtitle: string
  artwork: ReactNode
  /** Seconds; 0 until it is known. */
  duration: number
  languages: string[]
  onStart: () => void
}

/** The still over the film until it first plays; a click anywhere starts it with sound. */
export function VideoPoster({
  title,
  subtitle,
  artwork,
  duration,
  languages,
  onStart,
}: VideoPosterProps) {
  const { t } = useTranslation()

  return (
    <div
      role="presentation"
      className="absolute inset-0 cursor-pointer bg-highlight-soft"
      onClick={onStart}
    >
      {artwork}
      <div className="absolute inset-0 bg-linear-to-b from-transparent from-60% to-overlay/60" />
      <Button
        size="icon-lg"
        aria-label={t("videoPlayer.play")}
        className="absolute top-1/2 left-1/2 size-14 -translate-x-1/2 -translate-y-1/2 rounded-full md:size-22 [&_svg:not([class*='size-'])]:size-6 md:[&_svg:not([class*='size-'])]:size-9"
      >
        <Play className="fill-current" />
      </Button>
      <div className="absolute bottom-3 left-4 flex flex-col gap-1 text-white md:bottom-6 md:left-8">
        <p className="text-h3 font-semibold md:text-h2">{title}</p>
        <p className="text-small md:text-compact">{subtitle}</p>
      </div>
      <div className="absolute top-3 right-4 flex gap-2 md:top-6 md:right-6">
        {duration > 0 ? <span className={CHIP}>{clock(duration)}</span> : null}
        <span className={CHIP}>{languages.map((code) => code.toUpperCase()).join(" · ")}</span>
      </div>
    </div>
  )
}
