# Home redesign (#170, closes #194)

Implement the final Figma for Home (file _Kvintet – wireframy a sitemapa_, page `Design_Complete_Sprint_4_Michal`, frames listed in the #170 comments). We implement the design, we do not create it.

## Intent

Home has big empty areas and does not match the onboarding look. The new design turns Home into a **teaser**: a hero with the kvintet cover and one clear action, plus small info blocks below. Anything heavier (voting, leaving, icebreaker, full member list) leaves Home.

## Base and delivery

- Branch `feat/170-home-redesign`, cut from `feat/173-feed-redesign` (PR #233, draft, base `develop`). That branch already holds #171 (covers), #195 (corner background) and the #232 details dialog, which Home reuses.
- PR targets `feat/173-feed-redesign` until #233 merges, then `develop`. Description: "Closes #170, closes #194".

## Goals

Home matches Figma on desktop (1440) and phone (390), light and dark, in every state:

| State                   | Desktop frame | Phone frame                         |
| ----------------------- | ------------- | ----------------------------------- |
| Not in a kvintet        | H2            | M4 swipe deck, swiping, end of deck |
| After leaving a kvintet | H2b           | M4b                                 |
| Loading                 | H5            | M24                                 |
| Kvintet forming         | Home forming  | M4 forming                          |
| Kvintet active          | Home active   | M4 active                           |
| Profile not finished    | H1            | M27                                 |
| Error                   | H6            | M25                                 |

- No large unused areas; consistent with onboarding; follows `DESIGN.md` (no nested cards, no shadows except floating things).
- All text via `t()` in every locale file; dates and numbers via `src/lib/date.ts`.

## Non-goals

- Phone bottom tab bar (#197). The hamburger menu stays.
- Restyling the Kvintet page to KP1/KP2, its loading/error frames and phone Overview/Members tabs (#174, #175). The page is only created and filled with today's content.
- Per-slot availability (would need a schema and onboarding change).
- Any backend change.

## Anti-goals

- Home behaving differently from the feed when joining. Joining happens only in the details view.
- Voting or leaving becoming harder to reach than today.

## Decisions (user)

1. Scope: all Home frames, together with #194's data.
2. The hero and "Also for you" cards use **Details**, not Join (follow the issue text, not the Figma button; mention the mismatch in the PR).
3. Phone tab bar left out.
4. Forming/active content moves **as-is** to a real `/kvintet` route. Home hero's "Open your kvintet" leads there. A **Kvintet** header item appears while you are in a kvintet (Figma header shows Home · Kvintet · Feed).
5. Common time grid built on the client from the flags `GET /kvintets/mine` already returns (`weekdays/weekends` × `mornings/afternoons/evenings`). No backend change. Last message and unread keep their current queries.
6. Phone swipe deck: custom pointer-events deck, no new dependency.

## Approaches considered (swipe deck)

- **A, custom pointer-events deck (chosen):** drag past a threshold goes to the next kvintet, next card peeks, prev/next buttons and arrow keys are the accessible fallback. Exact Figma tilt and end-of-deck card. About 120 lines plus a test.
- B, CSS scroll-snap: least code, cannot do tilt or the swiping look.
- C, `embla-carousel`: new dependency, still needs custom tilt and end card.

## Design

**Routes.** `overview.tsx` only decides the state and renders one component per state (matches #216: `ProfileNotFinished`, `NoKvintet`, `FormingKvintet`, `ActiveKvintet`, shared `OverviewHeading`, in `features/kvintet`). New `kvintet.index.tsx` stops redirecting and renders the moved forming/active content (vote, leave, members, icebreaker, chat link). `ROUTES` gets the kvintet page; `nav.ts` shows the Kvintet item only when `isMember`. Not a member visiting `/kvintet` goes to Home. The "Kvintet begins" redirect and `beginsSeen` flow are unchanged.

**Hero (all kvintet states).** Two columns on desktop (text left, cover right), cover on top on phone. Reuses `FeedKvintetCover` / `KvintetCover`. Eyebrow, title, one line of text, buttons:

- Not in a kvintet: eyebrow "Best match for you", description, reason chips, "Who is in" block, buttons _Details_ (opens `KvintetDetailsDialog`, where Join lives) and none other.
- Forming: "Your kvintet · forming", "N of 5 seats are taken and X of Y want to start", button _Open your kvintet_.
- Active: "Your kvintet · active", last message line and unread count, buttons _Open your kvintet_ and _Open chat (N new)_.

**Below the hero.**

- Not in a kvintet (desktop): "Also for you" (matches 2 and 3) as horizontal cards (cover left, title, place/time line, `n / 5`, _Details_), then the "Home shows your top 3 only" footer with _Start your own_ and _Open the kvintet feed_. Left-kvintet notice sits above the hero (H2b).
- Forming: three hairline-separated blocks, no cards: Seats (blobatars, "N of 5 taken"), Voting (segmented progress bar, "X of Y want to start"), Next step.
- Active: Last message, Common time (2×3 grid, plus a one-line summary), Members (blobatars, "N people since <date>").

**Phone deck.** `SwipeDeck` shows one `ProposalCard`-style teaser at a time with the counter "1 OF 12", a thin progress bar, "See as list" (to the feed), _See details_ under the card and a "Nothing caught your eye? Start your own" block. After the last card, an end card ("That's all for now", _Start your own_, _Open the kvintet feed_, _Go through them again_). Desktop shows the hero plus two cards instead of the deck. The deck walks the whole feed returned by `GET /kvintets/feed`.

**Cards.** Same teaser rules as the feed (title 2 lines, description clamp, `+N` chips, one-line roles), reusing the feed card pieces from #173 where they fit.

**Loading, error, profile not finished.** Skeletons shaped like the new hero (H5/M24); error state is the hero layout with _Try again_ and _Open the kvintet feed_ and three hint blocks (H6/M25); profile-not-finished is the hero with a three-step list and three hint blocks (H1/M27). Existing StateAlert usage for errors is replaced where Figma differs.

**Common time grid.** Pure function from the preference flags to six cells; a cell is lit when its day type and its part of the day are both set. Covered by a unit test; shown to the user as "for all N of you".

**Docs.** `docs/ARCHITECTURE.md`: Home vs Kvintet page, the 2×3 grid being derived from independent flags (per-slot overlap would need a data-model change). Close #194 with that note.

## Tests

- Unit (Vitest): one test file per state component, deck behaviour (drag threshold, buttons, keys, end card), grid function, nav item visibility, route guard. The old 900-line `overview.test.tsx` is split.
- Locale parity test keeps passing (`cs.json` and `en.json` get the same keys).
- Selenium: update `OverviewPage` (vote and leave move to `/kvintet`, join goes through Details) and run **only** the tests that touch Home: `test_03_home`, `test_05_proposal_voting_and_leaving`, `test_06_active_kvintet_and_chat`, `test_07_product_tour`, and the Home cases of `test_12_phone_layout` (forming/active screens, details-sheet join, page-fits). Add a phone case for the swipe deck. `test_01`, `test_02`, `test_08`, `test_09` only if a selector or text they read changes. Never the full suite.
- Final check: `pnpm check-all`.

## Left to the builder

Exact spacing, colours and tokens from the Figma frames; dark-variant tweaks; swipe threshold and animation timing; translation wording for new keys (cs and en); whether the tour copy ("this is your home") needs a wording change after the move.

## Risks

- Moving forming/active content to `/kvintet` changes URLs that Selenium and the tour assume; page objects need updating.
- Branch depends on a draft PR (#233); if it changes, this branch needs a rebase.
- The grid is a cross-product of flags, so it can show a cell as common that no single member chose as that exact slot. This matches what the data can say today.
