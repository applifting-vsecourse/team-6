import { useEffect, useRef, useState, type SyntheticEvent } from "react"

import { useMediaQuery } from "@/lib/useMediaQuery"

// Dragging the volume to 0 mutes it and leaves the volume at 0, so unmuting must raise it too.
function unmute(media: HTMLVideoElement) {
  if (media.volume === 0) media.volume = 1
  media.muted = false
}

// A track that is "hidden" still loads its cues, so switching captions back on is instant.
function showCaptions(media: HTMLVideoElement | null, isOn: boolean) {
  const track = media?.textTracks[0]
  if (track) track.mode = isOn ? "showing" : "hidden"
}

/**
 * Plays the film in `video`: starts it (muted) when `frame` scrolls into view, never by itself
 * under reduced motion, and keeps the position when `src` changes with the language or theme.
 */
export function useVideoPlayer(src: string, captionsSrc: string) {
  const isReducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)")
  const frame = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  // Someone who paused it does not want it back when the page scrolls.
  const userPaused = useRef(false)
  // Where to carry on after a new file replaces the current one (language or theme changed).
  const pendingResume = useRef({ time: 0, isPlaying: false })

  const [hasStarted, setStarted] = useState(false)
  const [isPlaying, setPlaying] = useState(false)
  const [isEnded, setEnded] = useState(false)
  const [isMuted, setMuted] = useState(true)
  const [volume, setVolume] = useState(1)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [shouldShowCaptions, setCaptionsOn] = useState(true)

  // The file is swapped by hand rather than through the `src` prop: the position and whether it was
  // playing have to be read from the element before it starts loading the new file.
  useEffect(() => {
    const media = video.current
    if (!media || media.getAttribute("src") === src) return
    pendingResume.current = { time: media.currentTime, isPlaying: !media.paused && !media.ended }
    media.src = src
  }, [src])

  useEffect(() => {
    const element = frame.current
    const media = video.current
    if (!element || !media || isReducedMotion) return
    const play = () => {
      if (!userPaused.current && !media.ended) media.play().catch(() => undefined)
    }
    if (typeof IntersectionObserver === "undefined") {
      play()
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) play()
        else media.pause()
      },
      { threshold: 0.5 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [isReducedMotion])

  useEffect(
    () => showCaptions(video.current, shouldShowCaptions),
    [shouldShowCaptions, captionsSrc],
  )

  const toggle = () => {
    const media = video.current
    if (!media) return
    if (media.paused || media.ended) {
      if (media.ended) media.currentTime = 0
      userPaused.current = false
      media.play().catch(() => undefined)
    } else {
      userPaused.current = true
      media.pause()
    }
  }

  // The big button on the poster is a click, so sound is allowed.
  const startWithSound = () => {
    const media = video.current
    if (!media) return
    unmute(media)
    userPaused.current = false
    media.play().catch(() => undefined)
  }

  const toggleMute = () => {
    const media = video.current
    if (!media) return
    if (media.muted) unmute(media)
    else media.muted = true
  }

  const setLevel = (level: number) => {
    const media = video.current
    if (!media) return
    media.volume = level
    media.muted = level === 0
  }

  const seek = (seconds: number) => {
    if (video.current) video.current.currentTime = seconds
    setTime(seconds)
  }

  const videoEvents = {
    onPlay: () => {
      setPlaying(true)
      setEnded(false)
    },
    onPlaying: () => setStarted(true),
    onPause: () => setPlaying(false),
    onEnded: () => setEnded(true),
    onTimeUpdate: (event: SyntheticEvent<HTMLVideoElement>) =>
      setTime(event.currentTarget.currentTime),
    onLoadedMetadata: (event: SyntheticEvent<HTMLVideoElement>) => {
      const media = event.currentTarget
      setDuration(media.duration)
      showCaptions(media, shouldShowCaptions)
      const { time: at, isPlaying: didPlay } = pendingResume.current
      pendingResume.current = { time: 0, isPlaying: false }
      if (at > 0) media.currentTime = at
      if (didPlay) media.play().catch(() => undefined)
    },
    onVolumeChange: (event: SyntheticEvent<HTMLVideoElement>) => {
      setMuted(event.currentTarget.muted)
      setVolume(event.currentTarget.volume)
    },
  }

  return {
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
  }
}
