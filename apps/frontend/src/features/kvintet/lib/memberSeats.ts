import type { KvintetDetails, KvintetMember } from "@/features/kvintet/api/kvintetApi"
import type { SeatMember } from "@/features/kvintet/components/KvintetSeats"

/** You first, so the seat at the top of the ring and the first row of the list are yours. */
export function youFirst(members: KvintetMember[]): KvintetMember[] {
  return [...members].sort((a, b) => Number(b.isCurrentUser) - Number(a.isCurrentUser))
}

/**
 * The same seed everywhere for the same person. You are seeded by your session, because the
 * kvintet carries no username for anyone while it forms; people you have not met get a seat seed,
 * grey.
 */
export function seatSeed(
  kvintet: KvintetDetails,
  member: KvintetMember,
  index: number,
  ownSeed: string,
): SeatMember {
  // The server sends a name only for you, or for everyone once the kvintet is active.
  const tooltip = member.name?.trim() ? member.name : undefined
  if (member.isCurrentUser) return { seed: ownSeed, tooltip }
  return kvintet.status === "ACTIVE"
    ? { seed: member.username ?? member.userId, tooltip }
    : { seed: `${kvintet.id}-seat-${index}`, anonymous: true, tooltip }
}
