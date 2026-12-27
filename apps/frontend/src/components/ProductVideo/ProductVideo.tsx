import { useTranslation } from "react-i18next"

import captionsEn from "@/assets/video/captions.en.vtt?url"
import videoEnDark from "@/assets/video/video.en.dark.mp4?url"
import videoEnLight from "@/assets/video/video.en.light.mp4?url"
import { VideoPlayer, type VideoSources } from "@/components/VideoPlayer/VideoPlayer"

import { CafeTable } from "./CafeTable"

/**
 * One entry per language that has a film of its own; the rest see English. Adding Czech is the
 * three files plus a `cs` entry here (ARCHITECTURE.md, "Product video").
 */
export const PRODUCT_VIDEO_SOURCES: VideoSources = {
  en: { light: videoEnLight, dark: videoEnDark, captions: captionsEn },
}

/** The product film with its poster. Used by the landing page and "How it works". */
export function ProductVideo({ className }: { className?: string }) {
  const { t } = useTranslation()

  return (
    <VideoPlayer
      sources={PRODUCT_VIDEO_SOURCES}
      title={t("productVideo.posterTitle")}
      subtitle={t("productVideo.posterSubtitle")}
      artwork={<CafeTable />}
      className={className}
    />
  )
}
