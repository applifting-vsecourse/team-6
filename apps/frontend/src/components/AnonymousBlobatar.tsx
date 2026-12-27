import { Face, type BlobatarMotion } from "@/components/Face"

// `palette` takes hex, not CSS variables. This is the grey head of Figma `blob/anon`.
const ANONYMOUS_PALETTE = { head: "#CED4DE" }

type AnonymousBlobatarProps = {
  /** Seed by seat or membership, never by who the person is. */
  seed: string
  className?: string
  motion?: BlobatarMotion
}

/** Someone who is not in your group yet: a grey blobatar that reveals nothing about them. */
export function AnonymousBlobatar({ seed, className, motion }: AnonymousBlobatarProps) {
  return (
    <Face
      seed={seed}
      className={className}
      motion={motion}
      palette={ANONYMOUS_PALETTE}
    />
  )
}
