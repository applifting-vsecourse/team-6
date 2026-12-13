import type { KvintetDetails, KvintetMember } from "@/features/kvintet/api/kvintetApi"
import type { FeedKvintet } from "@/features/kvintet/api/kvintetFeedQueryOptions"

export const makeMember = (overrides: Partial<KvintetMember> = {}): KvintetMember => ({
  userId: "u1",
  name: "Jana",
  username: "jana",
  role: "Developer",
  teachTags: [],
  learnTags: [],
  interestTags: [],
  hasVoted: false,
  isCurrentUser: false,
  ...overrides,
})

/** A forming kvintet of four, three of whom want to start; you are the first member. */
export const makeKvintetDetails = (overrides: Partial<KvintetDetails> = {}): KvintetDetails => ({
  id: "k1",
  title: "AI at work – what really works",
  description: "Prompts that actually help with everyday work.",
  cover: "data-ai",
  status: "FORMING",
  createdAt: "2026-10-20T10:00:00Z",
  activatedAt: null,
  commonPreferences: null,
  capacity: 5,
  openSeatsCount: 1,
  members: [
    makeMember({ userId: "u1", isCurrentUser: true }),
    makeMember({ userId: "u2", name: "Petr", username: "petr", hasVoted: true }),
    makeMember({ userId: "u3", name: "Karel", username: "karel", hasVoted: true }),
    makeMember({ userId: "u4", name: "Eva", username: "eva", hasVoted: true }),
  ],
  voteStatus: {
    isOpen: true,
    minMembers: 3,
    canVote: true,
    userHasVoted: false,
    votedCount: 3,
    totalCount: 4,
  },
  beginsSeen: true,
  ...overrides,
})

export const makeFeedKvintet = (overrides: Partial<FeedKvintet> = {}): FeedKvintet => ({
  id: "f1",
  title: "AI at work – what really works",
  description:
    "One AI tool on real work every fortnight, and an honest verdict on what saved time.",
  categories: ["data-ai"],
  cover: "data-ai",
  capacity: 5,
  memberCount: 3,
  meetingFrequency: "BIWEEKLY",
  commonAvailability: {
    weekdays: true,
    weekends: false,
    mornings: false,
    afternoons: false,
    evenings: true,
  },
  members: [
    { position: "backend-developer", teach: [], learn: [], interests: [] },
    { position: "data-analyst", teach: [], learn: [], interests: [] },
    { position: "product-manager", teach: [], learn: [], interests: [] },
  ],
  reasons: [{ code: "availability" }],
  matches: true,
  ...overrides,
})
