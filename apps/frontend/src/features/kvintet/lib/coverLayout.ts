// Geometry of a cover scene (issue #171, "Scale and crop per cover size"). The scene art is
// 500x200; scene unit `u` sits at x = u + 90 and the scene proper is u = 0..320.
export const SCENE_WIDTH = 500
export const SCENE_HEIGHT = 200
const SCENE_PAD = 90

/** Five fixed seats in scene units: centre `x` and the `foot` line the avatar stands on. */
export const COVER_SEATS = [
  { x: 40, foot: 166 },
  { x: 100, foot: 176 },
  { x: 160, foot: 169 },
  { x: 220, foot: 178 },
  { x: 280, foot: 164 },
] as const

/** Seats are taken from the middle outwards (Figma K1: three joined stand on seats 2, 3 and 4). */
export const SEAT_ORDER = [2, 1, 3, 0, 4] as const

/** Index into the members list of whoever stands on seat `seat`, or -1 for a free seat. */
export const memberOfSeat = (seat: number) => SEAT_ORDER.indexOf(seat as 0 | 1 | 2 | 3 | 4)

/** Side of the avatar box in scene units. */
export const SEAT_BOX = 68

export type CoverLayout = {
  /** Pixels per scene unit; the art is scaled uniformly, never stretched. */
  scale: number
  /** Where the artwork starts, in px from the cover's top-left. */
  scene: { left: number; top: number; width: number; height: number }
  seats: { x: number; foot: number; box: number }[]
}

/** Scale and crop for a cover of `width` x `height` px. */
export function coverLayout(width: number, height: number): CoverLayout {
  const aspect = width / height
  let scale: number
  let top: number
  if (aspect <= 1.6) {
    scale = height / SCENE_HEIGHT
    top = 0
  } else if (aspect <= 1.74) {
    scale = width / 320
    top = Math.max(Math.min(4, 200 - height / scale), 188 - height / scale, 0)
  } else {
    scale = height / 184
    top = 4
  }
  // Negative: the extra landscape beside the scene fills a very wide cover.
  const left = (320 - width / scale) / 2

  return {
    scale,
    scene: {
      left: -scale * (SCENE_PAD + left),
      top: -scale * top,
      width: SCENE_WIDTH * scale,
      height: SCENE_HEIGHT * scale,
    },
    seats: COVER_SEATS.map((seat) => ({
      x: scale * (seat.x - left),
      foot: scale * (seat.foot - top),
      box: SEAT_BOX * scale,
    })),
  }
}
