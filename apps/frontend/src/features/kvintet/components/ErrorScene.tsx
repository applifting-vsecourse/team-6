import errorDark from "@/assets/kvintet-error.dark.svg"
import errorLight from "@/assets/kvintet-error.light.svg"
import { Face } from "@/components/Face"
import { ThemedImage } from "@/components/ThemedImage"
import { useTheme } from "@/lib/theme"

import { SKY } from "@/features/kvintet/components/KvintetCover"

/** The picture of KP7: the broken plug, with you beside it. Positions are the Figma's 640 x 400. */
export function ErrorScene({ ownSeed }: { ownSeed: string }) {
  const { theme } = useTheme()

  return (
    <div
      className="relative h-full min-h-56 overflow-hidden"
      style={{ backgroundColor: SKY[theme] }}
    >
      <div className="absolute inset-x-0 bottom-0 aspect-8/5">
        <ThemedImage
          light={errorLight}
          dark={errorDark}
          className="absolute inset-0 size-full"
        />
        {/* The flat ellipse under your feet, as on a cover; part of the scene, not a UI shadow. */}
        <span
          aria-hidden
          className="absolute top-[86.7%] left-[67.4%] h-[4.5%] w-[19%] rounded-[50%] bg-seat-shadow"
        />
        <Face
          seed={ownSeed || "kvintet-error"}
          motion="always"
          className="absolute top-[54.8%] left-[65%] aspect-square w-[23.75%]"
        />
      </div>
    </div>
  )
}
