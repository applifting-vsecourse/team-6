import type { AdminKvintet } from "@/features/admin/api/adminStatsQueryOptions"

export type Group = "active" | "canVote" | "waiting"

export const groupOf = (kvintet: AdminKvintet): Group =>
  kvintet.status === "ACTIVE" ? "active" : kvintet.votingOpen ? "canVote" : "waiting"

export const GROUPS: Group[] = ["active", "canVote", "waiting"]
