import { Fragment, useLayoutEffect, useRef, useState } from "react"

import {
  AnonymousBlobatar,
  Face,
  FreeSeat,
  type BlobatarMotion,
} from "@/components/AnonymousBlobatar"
import { ThemedImage } from "@/components/ThemedImage"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useTheme } from "@/lib/theme"
import { cn } from "@/lib/utils"

import type { FeedKvintet } from "@/features/kvintet/api/kvintetFeedQueryOptions"
import { SeatTooltip, type SeatMember } from "@/features/kvintet/components/KvintetSeats"
import { blobBottom } from "@/features/kvintet/lib/blobBottom"
import { coverLayout, memberOfSeat, SEAT_BOX, SEAT_ORDER } from "@/features/kvintet/lib/coverLayout"

// One light and one dark scene per category slug, named `<slug>.<theme>.svg`.
export const scenes = import.meta.glob<string>("@/assets/covers/*.svg", {
  eager: true,
  query: "?url",
  import: "default",
})
/** Scene shown for a slug that has no file of its own. */
export const FALLBACK_COVER = "software-development"

// The fallback files are bundled, so the lookup always succeeds.
export const sceneUrl = (cover: string, theme: "light" | "dark"): string =>
  (scenes[`/src/assets/covers/${cover}.${theme}.svg`] ??
    scenes[`/src/assets/covers/${FALLBACK_COVER}.${theme}.svg`])!

// Sky colour of every scene, so a very wide cover continues the picture sideways.
export const SKY = { light: "#e8eefc", dark: "#141d36" }

type KvintetCoverProps = {
  /** Category slug that names the scene: the `cover` field of the API. */
  cover: string
  /** At most five, members first; the rest of the seats are shown free. */
  members: SeatMember[]
  /** `always` for a lone group (a page header), `hover` in a list. */
  motion?: BlobatarMotion
  /** Only when the cover stands alone; leave it out when the text beside it says the same. */
  label?: string
  /** Size it with `className` (width and height); the scene is cropped, never stretched. */
  className?: string
}

// Anything with an id, a cover and one entry per member: the feed and the landing preview both fit.
type FeedCoverProps = Omit<KvintetCoverProps, "cover" | "members"> & {
  kvintet: Pick<FeedKvintet, "id" | "cover"> & { members: readonly unknown[] }
}

/** Grey seats for the members of a kvintet one may not name yet; the same ones wherever it shows. */
export const anonymousSeats = (kvintetId: string, count: number): SeatMember[] =>
  Array.from({ length: count }, (_, index) => ({
    seed: `${kvintetId}-seat-${index}`,
    anonymous: true,
  }))

/** The cover of a kvintet as the feed lists it: no names, so every face is a grey seat. */
export function FeedKvintetCover({ kvintet, ...props }: FeedCoverProps) {
  return (
    <KvintetCover
      cover={kvintet.cover}
      members={anonymousSeats(kvintet.id, kvintet.members.length)}
      {...props}
    />
  )
}

/** Size of the element in px, kept up to date. Zero until the first measurement. */
function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => {
      const { width, height } = element.getBoundingClientRect()
      setSize((previous) =>
        previous.width === width && previous.height === height ? previous : { width, height },
      )
    }
    measure()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [ref, size] as const
}

/**
 * The cover of a kvintet: a scene named after its first category with the five seats drawn on
 * top, members first (real faces, so their eyes still move), then free seats. Figma
 * `Cover/<category> · N joined`. The seats follow the crop rule of issue #171.
 */
export function KvintetCover({ cover, members, motion, label, className }: KvintetCoverProps) {
  const [ref, { width, height }] = useSize<HTMLDivElement>()
  const { theme } = useTheme()
  const light = sceneUrl(cover, "light")
  const dark = sceneUrl(cover, "dark")
  const layout = width > 0 && height > 0 ? coverLayout(width, height) : null

  return (
    <TooltipProvider>
      <div
        ref={ref}
        role={label ? "img" : undefined}
        aria-label={label}
        data-cover={cover}
        style={{ backgroundColor: SKY[theme] }}
        className={cn("relative overflow-hidden", className)}
      >
        {layout ? (
          <ThemedImage
            light={light}
            dark={dark}
            className="absolute max-w-none"
            style={layout.scene}
          />
        ) : null}
        {/* Drawn in member order (then the free seats), so the tab and reading order follow it. */}
        {SEAT_ORDER.map((i) => {
          const seat = layout?.seats[i]
          if (!seat) return null
          const member = members[memberOfSeat(i)]
          const box = seat.box
          const unit = box / SEAT_BOX
          return (
            <Fragment key={i}>
              {member ? (
                <>
                  {/* Joined seats only: the flat ellipse under the feet is part of the scene (Figma), not a UI
                  shadow. A free seat is just the dashed circle. */}
                  <span
                    aria-hidden="true"
                    className="absolute bg-seat-shadow"
                    style={{
                      left: seat.x - box * 0.36,
                      // Under the body of this very avatar, so the shadow is never above or below its feet.
                      top: seat.foot - 0.78 * box + blobBottom(member.seed) * box - 2.9 * unit,
                      width: box * 0.72,
                      height: 7 * unit,
                      // A true ellipse like Figma's; `rounded-full` on a 7px bar makes a pill.
                      borderRadius: "50%",
                    }}
                  />
                  <span
                    data-seat="member"
                    className="absolute"
                    style={{
                      left: seat.x - box / 2,
                      top: seat.foot - 0.78 * box,
                      width: box,
                      height: box,
                    }}
                  >
                    <SeatTooltip text={member.tooltip}>
                      {member.anonymous ? (
                        <AnonymousBlobatar
                          seed={member.seed}
                          motion={motion}
                          className="size-full"
                        />
                      ) : (
                        <Face
                          seed={member.seed}
                          motion={motion}
                          className="size-full"
                        />
                      )}
                    </SeatTooltip>
                  </span>
                </>
              ) : (
                <span
                  data-seat="free"
                  className="absolute"
                  style={{
                    left: seat.x - box * 0.33,
                    top: seat.foot - box * 0.635,
                    width: box * 0.66,
                    height: box * 0.66,
                  }}
                >
                  <FreeSeat className="size-full" />
                </span>
              )}
            </Fragment>
          )
        })}
      </div>
    </TooltipProvider>
  )
}
