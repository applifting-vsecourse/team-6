# Kvintet page redesign (#174 forming, #175 active)

Implement the final Figma for the kvintet page (file _Kvintet – wireframy a sitemapa_, page `Design_Complete_Sprint_4_Michal`, frames linked in the #174 and #175 comments). We implement the design, we do not create it.

## Base

Branch `feat/174-175-kvintet-pages` from `feat/170-home-redesign` (PR #234), which created the `/kvintet` page with the old content. A later PR targets that branch until #234 merges, with "Closes #174, closes #175".

## Goals

`/kvintet` and `/kvintet/begins` match Figma on desktop (1440) and phone (390), light and dark:

| State             | Desktop    | Phone                              |
| ----------------- | ---------- | ---------------------------------- |
| Forming, vote     | KP1        | MKP1 (Overview), MKP1m (Members)   |
| Forming, waiting  | KP1b       | MKP1b                              |
| Active            | KP2        | MKP2, MKP2m                        |
| Kvintet begins    | KP3        | MKP3                               |
| Leave             | KP5        | MKP5                               |
| Loading and error | KP6, KP7   | MKP6, MKP7                         |
| Edge cases        | 3129-13305 | 3129-13965, rules board 3130-14435 |

## Non-goals

Phone bottom tab bar (#197). Any backend change. A new details dialog.

## Decisions (user)

1. Long text is clamped as on the rules board (title 2 lines desktop / 3 phone; name 1, role 2, teaches and wants 2) with a `title` tooltip and tap to expand.
2. The kvintet description and the members' interests line stay, although Figma omits them.
3. The "Tip for the group" and "Next meeting" cards go.
4. The leave dialog matches Figma: no blobatar, no red box. The last-member warning stays.
5. The error illustration is exported from Figma.

## Approaches

- **Shared shell for both pages (chosen):** `KvintetPageLayout` holds the hero card, members, phone tabs and leaving; each page fills the right column.
- Restyle the two pages separately: duplicates hero, members and leaving.
- One configurable component with Home: the two pages differ too much.

## Design

- Desktop two columns: hero and members left, status (vote or chat), common time, icebreaker and leave right. Phone: hero, tabs Overview / Members (N), leave.
- Reuses `KvintetCover`, `MemberRows`, `CommonTimeGrid`, `HomeHero`, `InfoBlocks`, `VoteBar`, `LeaveKvintetDialog`, `ui/tabs`.
- "Last message · 10 min ago" uses a new `formatRelative` in `src/lib/date.ts`.
- The "The others carry on without you." hint is hidden for a lone member, for whom it would be false.

## Tests

Vitest for the route, begins page, leave dialog, clamping and `formatRelative`. Selenium: only `test_05`, `test_06`, and the `/kvintet` cases of `test_03`, `test_04` and `test_12`. Final check `pnpm check-all`.

## Update: member tags (Figma section 4, KP2f, MKP2mf and "Member tags - rules")

Added to the #174 and #175 comments after the first build; it replaces the single "teaches · wants" line.

- Each member has three labelled chip rows (`MemberTags`): Teaches, Wants to learn, Interests. Three tags, then "+N", which opens that row only; "Show less" closes it. Empty categories are hidden; none at all reads "No topics yet".
- Roles are clamped to 2 lines, also where they are the row's title (forming).
- The active page header is the title alone: "N people · since <date>" is gone.
- No backend change: `GET /kvintets/mine` already returns `interestTags`.
- Not done here: rule 6 of the board (the same rows in the feed and Home details dialog).
