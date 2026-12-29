import type { FeedKvintet } from "@/features/kvintet/api/kvintetFeedQueryOptions"
import {
  anonymousSeats,
  KvintetCover,
  type KvintetCoverProps,
} from "@/features/kvintet/components/KvintetCover"

// Anything with an id, a cover and one entry per member: the feed and the landing preview both fit.
type FeedCoverProps = Omit<KvintetCoverProps, "cover" | "members"> & {
  kvintet: Pick<FeedKvintet, "id" | "cover"> & { members: readonly unknown[] }
}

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
