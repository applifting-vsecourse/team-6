import type { ReactNode } from "react"
import { Captions, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Toggle } from "@/components/ui/toggle"
import { useTheme } from "@/lib/theme"

import { clock } from "./clock"
import { useVideoPlayer } from "./useVideoPlayer"
import { VideoPoster } from "./VideoPoster"

/** One language of the film: a picture per theme (the colours are baked in) and its subtitles. */
export type LanguageSource = { light: string; dark: string; captions: string }
/** English is the fallback for every language that has no film of its own yet. */
export type VideoSources = { en: LanguageSource } & Partial<Record<string, LanguageSource>>

type VideoPlayerProps = {
  sources: VideoSources
  title: string
  subtitle: string
  /** The still shown until the film first plays (and all the time under reduced motion). */
  artwork: ReactNode
  className?: string
}

/**
 * The product film. Starts muted when it scrolls into view (browsers only allow sound after a
 * click), never starts by itself under reduced motion, and has a visible way to turn sound on.
 * The film and its subtitles follow the current language and theme.
 */
export function VideoPlayer({ sources, title, subtitle, artwork, className }: VideoPlayerProps) {
  const { t, i18n } = useTranslation()
  const { theme } = useTheme()

  const language = i18n.resolvedLanguage ?? "en"
  const source = sources[language] ?? sources.en
  const captionsLanguage = sources[language] ? language : "en"

  const {
    frame,
    video,
    videoEvents,
    hasStarted,
    isPlaying,
    isEnded,
    isMuted,
    volume,
    time,
    duration,
    shouldShowCaptions,
    setCaptionsOn,
    toggle,
    startWithSound,
    toggleMute,
    setLevel,
    seek,
  } = useVideoPlayer(source[theme], source.captions)

  return (
    <div
      ref={frame}
      role="group"
      aria-label={title}
      className={className}
    >
      <div className="relative aspect-video overflow-hidden rounded-2xl border border-border bg-highlight-soft md:rounded-3xl">
        <video
          ref={video}
          muted
          playsInline
          disablePictureInPicture
          preload="metadata"
          className="size-full object-cover [&::cue]:bg-overlay/70 [&::cue]:text-white"
          {...videoEvents}
        >
          <track
            kind="captions"
            src={source.captions}
            srcLang={captionsLanguage}
            label={captionsLanguage.toUpperCase()}
            default
          />
        </video>

        {/* Clicking or tapping the picture plays or pauses it: a far bigger target than the buttons
          below. Keyboard and screen reader users have the play button in the row under it. */}
        <div
          role="presentation"
          className="absolute inset-0 cursor-pointer"
          onClick={toggle}
        />

        {hasStarted ? null : (
          <VideoPoster
            title={title}
            subtitle={subtitle}
            artwork={artwork}
            duration={duration}
            languages={Object.keys(sources)}
            onStart={startWithSound}
          />
        )}

        {hasStarted && isMuted ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={toggleMute}
            className="absolute top-3 left-3 h-auto rounded-full bg-overlay/70 px-3 py-2.5 text-small font-normal text-white hover:bg-overlay/80 hover:text-white"
          >
            <VolumeX />
            {t("videoPlayer.soundOff")}
          </Button>
        ) : null}
      </div>

      <div className="flex items-center gap-1 pt-2 md:gap-2">
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label={t(
            isEnded ? "videoPlayer.replay" : isPlaying ? "videoPlayer.pause" : "videoPlayer.play",
          )}
          onClick={toggle}
        >
          {isEnded ? <RotateCcw /> : isPlaying ? <Pause /> : <Play />}
        </Button>
        <span className="w-10 shrink-0 font-mono text-small text-muted-foreground tabular-nums max-md:hidden">
          {clock(time)}
        </span>
        <Slider
          aria-label={t("videoPlayer.seek")}
          className="h-10 cursor-pointer"
          min={0}
          max={duration || 1}
          step={0.1}
          value={[Math.min(time, duration || 1)]}
          onValueChange={([seconds]) => seek(seconds ?? 0)}
          disabled={duration === 0}
        />
        <Toggle
          size="lg"
          aria-label={t("videoPlayer.captions")}
          pressed={shouldShowCaptions}
          onPressedChange={setCaptionsOn}
        >
          <Captions />
        </Toggle>
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label={t(isMuted ? "videoPlayer.unmute" : "videoPlayer.mute")}
          onClick={toggleMute}
        >
          {isMuted ? <VolumeX /> : <Volume2 />}
        </Button>
        <Slider
          aria-label={t("videoPlayer.volume")}
          className="h-10 w-28 shrink-0 cursor-pointer max-md:hidden"
          min={0}
          max={1}
          step={0.05}
          value={[isMuted ? 0 : volume]}
          onValueChange={([level]) => setLevel(level ?? 0)}
        />
      </div>
    </div>
  )
}
