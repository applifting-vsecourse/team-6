import type { CSSProperties } from "react"

import { cn } from "@/lib/utils"

/**
 * Decorative corner background, Figma "Decor/Corners", variant B "Warm, quiet": two big blobs
 * bleeding off the top-right and bottom-left corners, plus small ones in the side margins.
 * Plain shapes, no faces: nobody mistakes them for people (DESIGN.md, "People are blobatars").
 * Colours are the `corner-*` tokens; opacities are the Figma ones, scaled by `--corner-strength`.
 *
 * Mount it as the first child of a `relative isolate overflow-clip` box.
 * It is aria-hidden, takes no clicks, has no motion, and never makes the page scroll sideways.
 */

type ShapeProps = { d: string[]; w: number; h: number; className: string; style: CSSProperties }

// Sizes and offsets below are Figma px at 1440 wide; `--s` scales the big blobs down to phone size (Figma M-frames).
function Shape({ d, w, h, className, style }: ShapeProps) {
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className={cn("absolute", className)}
      style={{ width: `calc(${w}px * var(--s))`, height: `calc(${h}px * var(--s))`, ...style }}
    >
      {d.map((p) => (
        <path
          key={p}
          d={p}
          fill="currentColor"
        />
      ))}
    </svg>
  )
}

const LUCIE =
  "M506.764 231.287C508.696 287.748 450.08 368.874 397.853 407.58C345.626 446.211 253.654 476.448 193.478 463.224C133.376 450 67.1086 384.921 36.7978 328.237C6.56128 271.552 -14.2403 177.425 11.9102 122.97C38.1351 68.5145 131.593 10.4187 193.998 1.3552C256.403 -7.70833 334.26 30.2545 386.412 68.5888C438.49 106.923 504.832 174.751 506.764 231.287Z"
const EVA = [
  "M56.4516 340.009C87.6289 340.009 112.903 314.735 112.903 283.558C112.903 252.381 87.6289 227.106 56.4516 227.106C25.2742 227.106 0 252.381 0 283.558C0 314.735 25.2742 340.009 56.4516 340.009Z",
  "M440.048 217.527C440.048 344.799 352.737 435.122 229.57 435.122C106.403 435.122 19.0225 344.799 19.0225 217.527C19.0225 90.2541 106.403 0 229.57 0C352.737 0 440.048 90.2541 440.048 217.527Z",
]
const PETR = [
  "M15.672 48.7475C24.3274 48.7475 31.344 41.7309 31.344 33.0755C31.344 24.42 24.3274 17.4034 15.672 17.4034C7.01659 17.4034 0 24.42 0 33.0755C0 41.7309 7.01659 48.7475 15.672 48.7475Z",
  "M25.98 42.2555C35.9543 42.2555 44.04 34.1697 44.04 24.1954C44.04 14.2212 35.9543 6.13545 25.98 6.13545C16.0057 6.13545 7.92 14.2212 7.92 24.1954C7.92 34.1697 16.0057 42.2555 25.98 42.2555Z",
  "M42.684 39.1834C52.8372 39.1834 61.068 30.9527 61.068 20.7995C61.068 10.6462 52.8372 2.41545 42.684 2.41545C32.5308 2.41545 24.3 10.6462 24.3 20.7995C24.3 30.9527 32.5308 39.1834 42.684 39.1834Z",
  "M59.376 40.9235C68.6146 40.9235 76.104 33.4341 76.104 24.1954C76.104 14.9568 68.6146 7.46745 59.376 7.46745C50.1374 7.46745 42.648 14.9568 42.648 24.1954C42.648 33.4341 50.1374 40.9235 59.376 40.9235Z",
  "M69.684 53.7155C81.0832 53.7155 90.324 44.4746 90.324 33.0755C90.324 21.6763 81.0832 12.4355 69.684 12.4355C58.2848 12.4355 49.044 21.6763 49.044 33.0755C49.044 44.4746 58.2848 53.7155 69.684 53.7155Z",
  "M74.412 38.5595C74.1 50.1035 69.18 66.7715 61.224 71.5355C53.256 76.2875 35.028 72.5915 26.628 67.0955C18.228 61.5995 11.004 48.4475 10.788 38.5595C10.572 28.6595 16.62 13.7675 25.344 7.71945C34.056 1.65945 54.924 -2.91255 63.108 2.22345C71.28 7.37145 74.724 27.0035 74.412 38.5595Z",
]
const ONDREJ =
  "M40.2304 20.6136C40.2304 33.1352 32.3344 41.2272 20.1152 41.2272C7.896 41.2272 0 33.1352 0 20.6136C0 8.092 7.896 0 20.1152 0C32.3344 0 40.2304 8.092 40.2304 20.6136Z"
const JANA = [
  "M8.8094 17.6188C13.6747 17.6188 17.6188 13.6747 17.6188 8.8094C17.6188 3.9441 13.6747 4.57764e-07 8.8094 4.57764e-07C3.9441 4.57764e-07 0 3.9441 0 8.8094C0 13.6747 3.9441 17.6188 8.8094 17.6188Z",
  "M16.6362 17.6188C21.5015 17.6188 25.4456 13.6747 25.4456 8.8094C25.4456 3.9441 21.5015 0 16.6362 0C11.7709 0 7.8268 3.9441 7.8268 8.8094C7.8268 13.6747 11.7709 17.6188 16.6362 17.6188Z",
  "M8.8094 0.00340008H16.6362V17.6188H8.8094V0.00340008Z",
]

export function CornerBackground() {
  return (
    <div
      aria-hidden="true"
      data-testid="corner-background"
      className="pointer-events-none absolute inset-0 -z-10 overflow-clip opacity-(--corner-strength) [--s:0.383] md:[--s:1]"
    >
      <Shape
        d={[LUCIE]}
        w={506.811}
        h={466.378}
        className="text-corner-peach opacity-45"
        style={{
          left: "calc(-193.2px * var(--s))",
          bottom: "calc(-102.4px * var(--s))",
          rotate: "-10deg",
        }}
      />
      <Shape
        d={EVA}
        w={440.048}
        h={435.122}
        className="text-corner-pink opacity-50"
        style={{
          right: "calc(-275.2px * var(--s))",
          top: "calc(-128.5px * var(--s))",
          rotate: "18deg",
        }}
      />
      {/* Small ones only where the side margins are wide enough (1440 and up), so they never sit behind content. */}
      <div className="hidden min-[1440px]:block">
        <Shape
          d={PETR}
          w={90.324}
          h={73.7201}
          className="text-corner-lilac opacity-40"
          style={{ right: 10, top: 600, "--s": 1 } as CSSProperties}
        />
        <Shape
          d={[ONDREJ]}
          w={40.2304}
          h={41.2272}
          className="text-corner-coral opacity-60"
          style={{ left: 52, top: 308, "--s": 1 } as CSSProperties}
        />
        <Shape
          d={JANA}
          w={25.4456}
          h={17.6188}
          className="text-corner-yellow opacity-70"
          style={{ right: 81, top: 388, "--s": 1 } as CSSProperties}
        />
      </div>
    </div>
  )
}
