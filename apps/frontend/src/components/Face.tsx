import { GazeBlobatar } from "@/components/GazeBlobatar"
import { HoverGazeBlobatar } from "@/components/HoverGazeBlobatar"
import { Blobatar } from "@/components/ui/blobatar"

/**
 * `always`: eyes follow the pointer all the time; for one large avatar or one group of five.
 * `hover`: static until hovered; for lists, so only one driver runs at a time.
 * Without it the avatar is static. See DESIGN.md, "People are blobatars".
 */
export type BlobatarMotion = "always" | "hover"

type FaceProps = {
  seed: string
  className?: string
  motion?: BlobatarMotion
  palette?: { head: string }
}

/** One avatar in the requested motion mode; the shared building block for seats and lists. */
export function Face({ seed, className, motion, palette }: FaceProps) {
  if (motion === "always") {
    return (
      <GazeBlobatar
        name={seed}
        animate="always"
        palette={palette}
        className={className}
      />
    )
  }
  if (motion === "hover") {
    return (
      <HoverGazeBlobatar
        name={seed}
        palette={palette}
        className={className}
      />
    )
  }
  return (
    <Blobatar
      name={seed}
      className={className}
      blobatar={palette ? { palette } : undefined}
    />
  )
}
