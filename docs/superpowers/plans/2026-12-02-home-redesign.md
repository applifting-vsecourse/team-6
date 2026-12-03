# Home redesign (#170, closes #194) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild Home as the Figma teaser in all seven states (desktop and phone), move today's forming/active content to a real `/kvintet` route, and add the phone swipe deck.

**Architecture:** `overview.tsx` only picks the state and renders one component per state from `features/kvintet/components/home/`. The old forming/active content moves unchanged into `features/kvintet/components/` behind a new `/kvintet` route. No backend change: the Common time grid is derived on the client from the flags `GET /kvintets/mine` already returns.

**Tech Stack:** React 19, Vite, TanStack Router/Query, Tailwind + shadcn kit, react-i18next, Vitest + Testing Library, Selenium (pytest).

**Spec:** `docs/superpowers/specs/2026-12-02-home-redesign-design.md` (read it first; Figma frames are the #170 comments, screenshots are fetched with the Figma tools, file key `BUeFxfnD93ERR4zwOwJAfZ`).

## Global Constraints

- Read `DESIGN.md` before any UI work; no nested cards, no `shadow-*` except on things that float (the CLI adds `shadow-xs`/`shadow-sm` to inputs and cards: strip them).
- Controls only from `src/components/ui/` (`pnpm dlx shadcn@latest add <name>` if one is missing); never hand-roll a control.
- No hardcoded UI text: `t("group.key")`, and every key goes into **both** `apps/frontend/src/i18n/locales/cs.json` and `en.json` (a test fails if they differ). Dates and numbers via `formatDate`/`formatNumber`/`formatDayAndMonth`/`formatList` from `src/lib/date.ts`. Server errors via `getErrorMessage`. Brand "Kvintet" stays literal.
- Commands: `pnpm frontend exec vitest run <file>` for one test file, `pnpm check-all` at the end. Do not start or restart the dev servers; assume they are up.
- Selenium: run **only** the named tests, never the full suite: `pnpm test:selenium <name> [<name>...]`.
- Join happens only in `KvintetDetailsDialog`; Home buttons are "Details" (`triggerLabel`).
- Deck below `md` (768 px) via `useMediaQuery("(min-width: 768px)")` from `@/lib/useMediaQuery` (jsdom answers "no match", so tests stub `window.matchMedia`).
- Out of scope: phone bottom tab bar (#197), restyling the `/kvintet` page (#174/#175), backend, schema.
- Commit after each task with the trailer `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

- Feed with 0, 1 or 2 items: desktop hides "Also for you" for missing items and still shows the footer buttons; deck with 1 item reads "1 OF 1" and goes straight to the end card on next.
- Deck gestures: a tap or a drag under the threshold opens/keeps the card, a vertical scroll is not hijacked (`touch-action: pan-y`), arrow keys and the prev/next buttons work, "Go through them again" resets to card 1.
- Common time with no overlapping flags: grid draws no lit cell, summary line is omitted, block still renders; `commonPreferences === null` hides the block.
- Leaving from `/kvintet`: Home shows "You left …" once; a reload does not show it again; the feed is refetched.
- `/kvintet` visited by a non-member goes to Home; an active member who has not seen "Kvintet begins" goes there first (both from Home and from `/kvintet`).
- Long title, long description, one very long word in hero and cards never widen the page (clamps and `wrap-anywhere`).

---

## File structure

| File                                                                                                                                        | Responsibility                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/routes/_ProtectedPages/overview.tsx`                                                                                                   | Loader, queries, picks the state component, "begins" redirect. Nothing else.                                                                                                |
| `src/routes/_ProtectedPages/kvintet.index.tsx`                                                                                              | `/kvintet` route (`requireOnboarded`) rendering `KvintetPage`.                                                                                                              |
| `features/kvintet/components/KvintetPage.tsx`                                                                                               | Chooses forming/active content, redirects non-members and unseen "begins".                                                                                                  |
| `features/kvintet/components/FormingKvintetPage.tsx`, `ActiveKvintetPage.tsx`                                                               | Today's State 3 / State 4 markup, moved as-is.                                                                                                                              |
| `features/kvintet/components/MemberRows.tsx`, `CommonTime.tsx`                                                                              | Moved out of `overview.tsx`.                                                                                                                                                |
| `features/kvintet/lib/memberSeats.ts`                                                                                                       | `youFirst`, `seatSeed` moved out of `overview.tsx`.                                                                                                                         |
| `features/kvintet/lib/commonTimeGrid.ts`, `components/CommonTimeGrid.tsx`                                                                   | The 2×3 grid.                                                                                                                                                               |
| `features/kvintet/hooks/useLeftKvintet.ts`                                                                                                  | Carries "you left X" from `/kvintet` to Home.                                                                                                                               |
| `features/kvintet/components/home/*`                                                                                                        | `OverviewHeading`, `HomeHero`, `InfoBlocks`, `HomeLoading`, `HomeError`, `ProfileNotFinishedHome`, `FormingHome`, `ActiveHome`, `NoKvintetHome`, `AlsoForYou`, `SwipeDeck`. |
| `components/Header/nav.ts`, `HeaderNav.tsx`, `MobileMenu.tsx`, `Header.tsx`, `features/auth/components/AppHeader.tsx`, `app/SiteHeader.tsx` | "Kvintet" item for members.                                                                                                                                                 |
| `tests_selenium/pages/overview_page.py`, `kvintet_page.py` (new)                                                                            | Page objects.                                                                                                                                                               |

## New translation keys (EN from Figma; write cs in the same tone as the existing file)

`nav.kvintet` "Kvintet" · `overview.hero.bestMatch` "BEST MATCH FOR YOU" · `overview.hero.details` "Details" · `overview.hero.openKvintet` "Open your kvintet" · `overview.hero.eyebrowForming` "YOUR KVINTET · FORMING" · `overview.hero.eyebrowActive` "YOUR KVINTET · ACTIVE" · `overview.hero.formingText` "{{seats}} of {{capacity}} seats are taken and {{voted}} of {{total}} want to start. Open your kvintet to vote or see who is in." · `overview.hero.formingTextWaiting` "{{seats}} of {{capacity}} seats are taken. Open your kvintet to see who is in." · `overview.hero.activeText` "{{author}}: “{{body}}”" · `overview.hero.activeTextEmpty` "Plan your next meeting together." · `overview.hero.unreadSentence_one/_other` "You have {{count}} new message(s)." · `overview.noKvintet.leadBest` "This Kvintet suits you the best." · `overview.forming.subtitle` "Your kvintet is forming." · `overview.active.waitingSubtitle` "Your kvintet is waiting for you." · `overview.blocks.seats/voting/nextStep/lastMessage/commonTime/members` "Seats/Voting/Next step/Last message/Common time/Members" · `overview.blocks.seatsTaken` "{{filled}} of {{capacity}} taken" · `overview.blocks.votingCount` "{{voted}} of {{total}} want to start" · `overview.blocks.nextStepVote` "Open the kvintet to vote" · `overview.blocks.nextStepWait` "Waiting for more people" · `overview.blocks.lastMessageMeta_one/_other` "{{when}} · {{count}} new message(s)" · `overview.blocks.commonTimeFor` "for all {{count}} of you" · `overview.blocks.membersSince_one/_other` "{{count}} person/people since {{date}}" · `overview.alsoForYou.title` "Also for you" · `overview.alsoForYou.subtitle` "Your 2nd and 3rd best matches" · `overview.topThree.title` "Home shows your top 3 only" · `overview.topThree.hint` "Want to see more? Browse every kvintet in the kvintet feed." · `overview.topThree.feed` "Open the kvintet feed" · `overview.deck.lead` "Swipe through the kvintets that fit you." · `overview.deck.counter` "{{current}} OF {{total}}" · `overview.deck.counterDone` "{{total}} OF {{total}} · ALL SEEN" · `overview.deck.seeAsList` "See as list" · `overview.deck.seeDetails` "See details" · `overview.deck.hint` "Swipe for the next kvintet · tap the card for details" · `overview.deck.previous/next` "Previous kvintet"/"Next kvintet" (aria) · `overview.deck.nothingCaught` "Nothing caught your eye?" · `overview.deck.startOwnHint` "Start your own – others will join." · `overview.deck.endTitle` "That’s all for now" · `overview.deck.endText_one/_other` "You’ve seen all {{count}} kvintet(s) that fit you. New ones show up as people start them – your seat is waiting in one of them." · `overview.deck.again` "Go through them again" · `overview.error.eyebrow` "SOMETHING WENT WRONG" · `overview.error.feed` "Open the kvintet feed" · `overview.error.hintConnection.title/text`, `hintFeed.title/text`, `hintStuck.title/text` ("Check your connection / A weak signal is the most common cause. Then try again." · "Browse the kvintet feed / It loads separately – you can still look around." · "Still stuck? / Contact support and we will look at it with you.") · `overview.profileNotFinished.steps.role/days/expectations` "Your role/Your days and times/Your expectations" · `.done` "Done" · `.aboutMinute` "About 1 minute" · `overview.profileNotFinished.hint1/2/3.title/text` ("Matched by topic / We compare what you can teach with what you want to learn." · "Five seats, no more / A kvintet is you and up to four others – never a crowd." · "Meets when it suits you / Your days and times decide who you are matched with."). Existing `overview.error.text` changes to "Something broke on our side. Your kvintet is safe."

---

### Task 1: Branch and docs

**Files:** commit `docs/superpowers/specs/2026-12-02-home-redesign-design.md` and this plan.

- [ ] **Step 1:** `git checkout -b feat/170-home-redesign` (from `feat/173-feed-redesign`, the current branch).
- [ ] **Step 2:** `git add docs/superpowers && git commit -m "docs(home): design and plan for the Home redesign (#170, #194)"`.

### Task 2: Common time grid

**Files:** Create `features/kvintet/lib/commonTimeGrid.ts` (+ `.test.ts`), `features/kvintet/components/CommonTimeGrid.tsx` (+ `.test.tsx`).

**Interfaces:**

- Produces: `type TimeCell = { day: "weekdays" | "weekends"; part: "mornings" | "afternoons" | "evenings"; isCommon: boolean }`; `commonTimeGrid(prefs: CommonPreferences): TimeCell[]` (six cells, row-major weekdays then weekends, parts in the order morning, afternoon, evening); `CommonTimeGrid({ prefs, peopleCount }: { prefs: CommonPreferences; peopleCount: number })`. `CommonPreferences` is from `features/kvintet/api/kvintetApi`.

- [ ] **Step 1: Failing tests.** `commonTimeGrid.test.ts`: `it("lights a cell only when its day and its part are both common")` with weekdays+afternoons+evenings → exactly cells (weekdays, afternoons) and (weekdays, evenings) have `isCommon: true`; `it("lights nothing when no day or no part is common")` → all six false. `CommonTimeGrid.test.tsx`: renders column headers Mornings/Afternoons/Evenings and row headers Weekdays/Weekends from `kvintet.preferences.*`, `overview.blocks.commonTime`, "for all 5 of you", marks lit cells with `data-common="true"` and a check icon with an accessible name, shows the summary from `formatSharedPreferences` ("weekdays · afternoons · evenings · every two weeks" ordering as that helper produces), and omits the summary element when it is empty.
- [ ] **Step 2:** `pnpm frontend exec vitest run src/features/kvintet/lib/commonTimeGrid.test.ts src/features/kvintet/components/CommonTimeGrid.test.tsx` → FAIL (modules missing).
- [ ] **Step 3:** Implement both. Table uses a real `<table>`; lit cell uses `border-highlight bg-highlight-soft` tokens like `chipClass` in `KvintetDetailsDialog.tsx`; no shadow. Add the `overview.blocks.commonTime*` keys to cs and en.
- [ ] **Step 4:** Same command → PASS.
- [ ] **Step 5:** Commit `feat(home): common time grid`.

### Task 3: "Kvintet" header item for members

**Files:** Modify `app/routes.ts` (`kvintet: "/kvintet"`), `components/Header/nav.ts`, `HeaderNav.tsx`, `MobileMenu.tsx`, `Header.tsx`, `features/auth/components/AppHeader.tsx`, `app/SiteHeader.tsx`; Test `components/Header/nav.test.ts`, extend `MobileMenu.test.tsx`, `features/auth/components/AppHeader.test.tsx`.

**Interfaces:**

- Produces: `navItemsFor(isMember: boolean)` in `nav.ts` returning Home, Kvintet (only when `isMember`), Feed in that order; `Header`/`AppHeader` prop `isMember?: boolean` (default false); `SiteHeader` passes the `isMember` it already has. `HeaderNav` and `MobileMenu` map `navItemsFor(isMember)` instead of `NAV_ITEMS`. The Kvintet link is exact-active (`HeaderNavLink` already sets `activeOptions.exact`, so `/kvintet/messages` and `/kvintet/feed` do not light it).

- [ ] **Step 1: Failing tests.** `nav.test.ts`: `navItemsFor(false)` has no `/kvintet` item; `navItemsFor(true)` order is `/overview`, `/kvintet`, `/kvintet/feed`. `MobileMenu.test.tsx`: with `isMember` the menu lists "Kvintet" before the feed item.
- [ ] **Step 2:** run the three test files → FAIL.
- [ ] **Step 3:** Implement; add `nav.kvintet` to both locales.
- [ ] **Step 4:** run → PASS; `pnpm frontend type-check`.
- [ ] **Step 5:** Commit `feat(nav): Kvintet item in the header for members`.

### Task 4: Carry "you left X" to Home

**Files:** Create `features/kvintet/hooks/useLeftKvintet.ts` (+ test); modify `features/kvintet/api/kvintetKeys.ts` (`left: () => [...kvintetKeys.all, "left"] as const`).

**Interfaces:**

- Produces: `useLeftKvintet(): { title: string | null; remember: (title: string) => void; clear: () => void }`, backed by the query cache (not the URL, not local state) so it survives the navigation to Home and is gone after a reload.

- [ ] **Step 1: Failing test** (`renderHook` with a `QueryClientProvider`): `title` is `null`; after `remember("Excel")` a second hook instance on the same client reads `"Excel"`; `clear()` returns it to `null`.
- [ ] **Step 2:** `pnpm frontend exec vitest run src/features/kvintet/hooks/useLeftKvintet.test.tsx` → FAIL.
- [ ] **Step 3:** Implement with `useQueryClient` + `useQuery({ queryKey: kvintetKeys.left(), enabled: false, initialData: null, staleTime: Infinity })`; `remember`/`clear` use `setQueryData`.
- [ ] **Step 4:** → PASS. **Step 5:** Commit `feat(kvintet): remember the kvintet you just left`.

### Task 5: `/kvintet` page with today's content

**Files:** Create `features/kvintet/lib/memberSeats.ts`, `components/MemberRows.tsx`, `components/CommonTime.tsx`, `components/FormingKvintetPage.tsx`, `components/ActiveKvintetPage.tsx`, `components/KvintetPage.tsx`, `routes/_ProtectedPages/kvintet.index.tsx` (replace the redirect), a test file per component (move the matching cases out of `routes/_ProtectedPages/overview.test.tsx`: "State 3", "State 4", leave, vote, icebreaker, unread, last message, begins redirect). `routeTree.gen.ts` regenerates on `pnpm frontend build`/dev; commit the result.

**Interfaces:**

- Consumes: `useLeftKvintet` (Task 4), `useMyKvintet`, `LeaveKvintetDialog`, `StartKvintetDialog` unchanged.
- Produces: `youFirst(members: KvintetMember[]): KvintetMember[]`, `seatSeed(kvintet: KvintetDetails, member: KvintetMember, index: number, ownSeed: string): SeatMember` (moved verbatim); `MemberRows({ kvintet, ownSeed })`; `CommonTime({ kvintet })`; `FormingKvintetPage({ kvintet }: { kvintet: KvintetDetails })` and `ActiveKvintetPage({ kvintet })` own their hooks (vote, leave, messages, unread, icebreaker state); `KvintetPage()` renders a plain `role="status"` placeholder (`overview.loading`) while loading, a `StateAlert` with a `common.retry` button on error (as `OverviewError` does today), `<Navigate to={ROUTES.overview} replace />` when there is no kvintet, `<Navigate to={ROUTES.kvintetBegins} replace />` when ACTIVE and `!beginsSeen`, otherwise forming/active content. After a successful leave: `remember(kvintet.title)` then `navigate({ to: ROUTES.overview })`.

- [ ] **Step 1: Failing tests.** `KvintetPage.test.tsx`: no kvintet → renders `Navigate` to `/overview`; ACTIVE unseen → to `/kvintet/begins`; FORMING with 3 members shows "Start now" and the seats status; clicking it posts `kvintets/mine/vote`. `FormingKvintetPage.test.tsx` / `ActiveKvintetPage.test.tsx`: the moved cases, unchanged assertions. Leave test: confirming leave deletes `kvintets/mine/membership`, then `navigate` is called with `{ to: "/overview" }` and `useLeftKvintet().title` equals the kvintet title.
- [ ] **Step 2:** run the new test files → FAIL.
- [ ] **Step 3:** Cut the State 3 / State 4 blocks, `MemberRows`, `CommonTime`, `youFirst`, `seatSeed`, `COVER_CLASS`, `LEAVE_BUTTON_CLASS`, `ICEBREAKER_KEYS` out of `overview.tsx` into the files above with no markup change (same keys, same classes). Leave `overview.tsx` compiling by temporarily importing them back; Task 10 rewrites it.
- [ ] **Step 4:** run the new files plus `overview.test.tsx` → PASS (the moved cases are deleted from the old file in this task).
- [ ] **Step 5:** `pnpm frontend type-check`; commit `feat(kvintet): a real /kvintet page with the forming and active content`.

### Task 6: Hero shell and the simple Home states

**Files:** Create in `features/kvintet/components/home/`: `OverviewHeading.tsx`, `HomeHero.tsx`, `InfoBlocks.tsx`, `HomeLoading.tsx`, `HomeError.tsx`, `ProfileNotFinishedHome.tsx`, one `.test.tsx` each.

**Interfaces:**

- Produces: `OverviewHeading({ subtitle }: { subtitle?: string })` — the only `<h1>` ("Hi, {firstName}" via `overview.greeting`/`greetingAnonymous` and `useSession`), always the first element in `main`; `HomeHero({ eyebrow, isEyebrowDestructive, title, actions, media, children }: { eyebrow: string; isEyebrowDestructive?: boolean; title: string; actions?: ReactNode; media: ReactNode; children?: ReactNode })` — one bordered `bg-card` section, text left and media right from `md`, media on top below it, title is an `<h2>`, `aria-labelledby` set; `InfoBlocks({ children })` and `InfoBlock({ title, children }: { title: string; children?: ReactNode })` — three columns from `md`, each under a hairline top border, no card; `HomeLoading()` (skeleton in the hero shape, `role="status"`, `overview.loading`); `HomeError({ onRetry }: { onRetry: () => void })` (destructive eyebrow, "Try again" button + "Open the kvintet feed" link, three hint blocks); `ProfileNotFinishedHome()` (hero with the static "STEP 1 OF 3 DONE" badge, three-row checklist, "Finish your profile" link to `ROUTES.onboarding`, three hint blocks).
- Media for these three uses a sky-coloured panel with `GazeBlobatar` (as today); the Figma illustrations (pencil/checklist, unplugged cable) do not exist in the repo, so do not draw new ones.

- [ ] **Step 1: Failing tests.** Heading test: with a session name "Jana Nováková" renders `Hi, Jana` as `h1` and no other `h1` in the tree; without a name renders `overview.greetingAnonymous`. `HomeError`: clicking "Try again" calls `onRetry`; the feed link points to `/kvintet/feed`; shows the three hint titles; has `role="alert"`. `ProfileNotFinishedHome`: link to `/onboarding`, three step rows, "Done" on the first only. `HomeLoading`: `role="status"` and no heading.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement and add keys (cs, en). **Step 4:** → PASS. **Step 5:** commit `feat(home): hero shell, loading, error and unfinished-profile states`.

### Task 7: Forming and active Home

**Files:** Create `home/FormingHome.tsx`, `home/ActiveHome.tsx` + tests.

**Interfaces:**

- Consumes: `HomeHero`, `InfoBlocks`, `CommonTimeGrid` (Task 2), `KvintetCover`, `youFirst`, `seatSeed` (Task 5), `useUnreadMessages`, `messagesQueryOptions`.
- Produces: `FormingHome({ kvintet, ownSeed }: { kvintet: KvintetDetails; ownSeed: string })`, `ActiveHome({ kvintet, ownSeed }: { kvintet: KvintetDetails; ownSeed: string })`. Both render `OverviewHeading` with `overview.forming.subtitle` / `overview.active.waitingSubtitle`, then the hero, then blocks.
  - Forming hero: eyebrow `overview.hero.eyebrowForming`, title = kvintet title, text `formingText` when `voteStatus.canVote || userHasVoted || members.length >= 3` else `formingTextWaiting`, one button "Open your kvintet" (`Link` to `ROUTES.kvintet`), media = `KvintetCover` with `youFirst(members).map(seatSeed…)`. Blocks: Seats (the members as small `size-8` faces drawn the way `MemberRows` draws them, `AnonymousBlobatar` for others and `Face` for you, plus "N of 5 taken"), Voting (segmented bar: `totalCount` segments, `votedCount` filled, `role="progressbar"` with `aria-valuenow/valuemax`, and "X of Y want to start"; hidden when `members.length < 3`), Next step (`nextStepVote` when you can vote and have not, else `nextStepWait`).
  - Active hero: eyebrow active, title, text = last USER message as `activeText` plus `unreadSentence` when unread > 0, else `activeTextEmpty`; buttons "Open your kvintet" and "Open chat" / "Open chat (N new)" (`ROUTES.kvintetMessages`). Blocks: Last message (name or "You" via `chat.you`, body clamped to 2 lines, `lastMessageMeta` with `formatDate`; falls back to `activeTextEmpty`), Common time (`CommonTimeGrid` with `peopleCount = members.length`; whole block omitted when `commonPreferences` is null), Members (small faces, `membersSince` with `formatDayAndMonth(activatedAt ?? createdAt)`).

- [ ] **Step 1: Failing tests** (reuse the api mock helpers from the old `overview.test.tsx`, move them to `src/test/overviewMocks.ts` if a second file needs them): forming 4 of 5 / 3 of 4 voted → hero text "4 of 5 seats are taken and 3 of 4 want to start…", progressbar `aria-valuenow=3 aria-valuemax=4`, link "Open your kvintet" → `/kvintet`; forming with 2 members → waiting text and no progressbar; active with unread 2 → "Open chat (2 new)" and the sentence "You have 2 new messages."; active ignores SYSTEM lines (last USER message shown); your own message author reads "You"; common-time block hidden when `commonPreferences` is null; members block says "5 people since …".
- [ ] **Step 2:** FAIL. **Step 3:** implement, add keys. **Step 4:** PASS. **Step 5:** commit `feat(home): forming and active Home as hero plus three blocks`.

### Task 8: Home without a kvintet (desktop)

**Files:** Create `home/NoKvintetHome.tsx`, `home/AlsoForYou.tsx` + tests.

**Interfaces:**

- Consumes: `kvintetFeedQueryOptions`, `useJoinKvintet`, `KvintetDetailsDialog` (props `kvintet, isJoining, isDisabled, onJoin, triggerClassName, triggerLabel`), `FeedKvintetCover`, `describeReason`, `formatSharedPreferences`, `StartKvintetDialog`, `useLeftKvintet`.
- Produces: `NoKvintetHome()` (owns the feed query, join mutation, `joiningId`, start dialog; renders `OverviewHeading` with `leadBest`/`leadAfterLeave`, the left notice when `useLeftKvintet().title`, then desktop or deck by `useMediaQuery("(min-width: 768px)")`); `AlsoForYou({ items, joiningId, onJoin }: { items: FeedKvintet[]; joiningId: string | null; onJoin: (id: string) => void })` — horizontal cards (cover left, title clamped 2 lines, place/time line from `formatSharedPreferences`, `n / 5`, a "Details" dialog trigger).
  - Desktop: hero = best match (`items[0]`): eyebrow `bestMatch`, title, description (3 lines), reason chips (`describeReason`), "WHO IS IN" block (roles one line + free seats as `KvintetCard` does), one button `KvintetDetailsDialog` with `triggerLabel={t("overview.hero.details")}`; media = `FeedKvintetCover`. Then `AlsoForYou` for `items[1..2]` (omitted when none), then the top-3 footer (hairline, `topThree.title/hint`, "Start your own" opens `StartKvintetDialog`, "Open the kvintet feed" links to `ROUTES.kvintetFeed`).
  - States: feed loading → `HomeLoading`; feed error → `HomeError` with `onRetry = feedQuery.refetch` (keeps the greeting); empty feed → heading, `overview.noKvintet.empty` text and the footer buttons.

- [ ] **Step 1: Failing tests** (matchMedia stubbed to desktop): hero shows the first item's title and a "Details" button, no "Join" button outside the dialog; opening Details and pressing "Join this kvintet" posts `kvintets/<id>/join` (and a failure toasts and invalidates the feed, moved from the old test); two more items render in "Also for you" with their own Details; with one item there is no "Also for you"; with zero items the empty text and both footer buttons show; `useLeftKvintet` title shows `overview.noKvintet.leftNotice`, and unmounting `NoKvintetHome` calls `clear()` so the notice shows once per visit; "Start your own" opens the start dialog; 25-character-long word in a title does not break layout (assert `wrap-anywhere`/clamp classes via `toHaveClass`).
- [ ] **Step 2:** FAIL. **Step 3:** implement, add keys. **Step 4:** PASS. **Step 5:** commit `feat(home): best match, also-for-you and top-3 footer`.

### Task 9: Phone swipe deck

**Files:** Create `home/SwipeDeck.tsx` + `SwipeDeck.test.tsx`; modify `NoKvintetHome.tsx` to render it when the media query does not match.

**Interfaces:**

- Produces: `SwipeDeck({ items, joiningId, onJoin, onStartOwn }: { items: FeedKvintet[]; joiningId: string | null; onJoin: (id: string) => void; onStartOwn: () => void })`. Renders: counter `deck.counter`/`deck.counterDone`, `deck.seeAsList` link to `ROUTES.kvintetFeed`, a thin progress bar (`role="progressbar"`), the current card (cover on top, topic chip, `n / 5`, title, description, "WHO IS IN" block, reason chips, place/time line — reuse the card pieces from `KvintetCard.tsx`; extract a shared `KvintetCardBody` if copying would exceed ~30 lines), a `KvintetDetailsDialog` trigger "See details" under it, `deck.hint`, and the "Nothing caught your eye? / Start your own" block (button calls `onStartOwn`). After the last item an end card (`endTitle`, `endText`, "Start your own", "Open the kvintet feed", "Go through them again" → index 0).
- Gesture rules (pointer events on the card, `touch-action: pan-y`): horizontal drag ≥ 80 px or velocity > 0.5 px/ms moves on (left = next, right = previous, previous is ignored on card 1); a smaller drag springs back; the card tilts with `rotate(dx / 20 deg)` and follows the finger; a pointer-up with < 8 px movement counts as a tap and opens details (same `data-details-trigger` click as `KvintetCard`). Prev/next are visually hidden-until-focus buttons with `deck.previous/next` labels; `ArrowLeft`/`ArrowRight` on the focused deck do the same. `prefers-reduced-motion` skips the animation. A live region announces the counter.

- [ ] **Step 1: Failing tests** (user-event pointer API; stub `getBoundingClientRect`): three items → "1 OF 3"; dragging 100 px left → "2 OF 3" and second title visible; dragging 30 px → still "1 OF 3"; right drag on card 1 does nothing; `ArrowRight` advances; reaching the end shows "That’s all for now" and "3 OF 3 · ALL SEEN"; "Go through them again" → "1 OF 3"; one item → "1 OF 1" and next goes to the end card; the card has `touch-action: pan-y` (`toHaveStyle`), so a vertical scroll is left to the browser; tap (pointer down/up, no movement) opens the details dialog; "See details" opens it; zero items renders the empty text, not a deck.
- [ ] **Step 2:** FAIL. **Step 3:** implement (no new dependency), add keys. **Step 4:** PASS. **Step 5:** commit `feat(home): swipe deck for the phone`.

### Task 10: Rewire `overview.tsx`

**Files:** Modify `routes/_ProtectedPages/overview.tsx` (down to loader, queries, state choice); split/shrink `routes/_ProtectedPages/overview.test.tsx`.

**Interfaces:**

- Consumes: everything above. The route keeps: loader (`ensureQueryData(authSessionQueryOptions())`), profile query, `useMyKvintet(isOnboarded)`, the "begins" `Navigate`, loading and error choice.
- Behaviour: not onboarded → `ProfileNotFinishedHome`; loading → `OverviewHeading` + `HomeLoading`; profile or myKvintet error → `OverviewHeading` + `HomeError` whose retry refetches each failed query; onboarded, no kvintet → `NoKvintetHome`; FORMING → `FormingHome`; ACTIVE (begins seen) → `ActiveHome`. `ownSeed = user?.username ?? user?.id ?? ""`.

- [ ] **Step 1: Failing tests** (`overview.test.tsx`, now only state selection): each of the six states renders its marker (profile link, skeleton `role="status"`, error `role="alert"` with retry refetching both failed queries, best-match hero, forming hero, active hero); an ACTIVE unseen kvintet renders `Navigate` to `/kvintet/begins`; every state has exactly one `h1` and it is the first element in `main` (spec: Selenium `test_03` asserts nothing is above it).
- [ ] **Step 2:** FAIL. **Step 3:** rewrite `overview.tsx`; delete the inline components (`ProposalCard`, `OverviewSkeleton`, `OverviewError`, leftovers) and any now-unused `overview.*` keys **only if** nothing else references them (grep cs/en and `tests_selenium`). **Step 4:** `pnpm frontend exec vitest run src/routes src/features/kvintet src/components` → PASS. **Step 5:** `pnpm frontend lint:check && pnpm frontend type-check`; commit `refactor(home): overview only picks the state`.

### Task 11: Selenium

**Files:** Modify `tests_selenium/pages/overview_page.py` (Home only: `wait_for_heading` stays on the greeting; add `open_details(title)`, `join_from_details(title)`, `hero_title()`); create `tests_selenium/pages/kvintet_page.py` (`path = "/kvintet"`; `wait_for_heading`, `vote`, `can_vote`, `open_leave_dialog`, `confirm_leave`, `cancel_leave`, `main_text` — moved from `OverviewPage`); modify `test_03_home.py`, `test_05_proposal_voting_and_leaving.py`, `test_06_active_kvintet_and_chat.py`, `test_07_product_tour.py`, `test_12_phone_layout.py`.

- [ ] **Step 1: Update tests to the new behaviour** (keep their intent):
  - `test_03`: heading assertions stay on Home (greeting is the h1); `test_members_are_listed_on_a_phone` moves to `KvintetPage(...).open()` at `/kvintet` and still waits for `people[1][0]["name"]`.
  - `test_05`: vote, waiting, names-hidden, leave tests open `KvintetPage` (headings `overview.forming.heading`/`overview.active.heading` stay on that page); after leave, assert the URL is `/overview` and the text `overview.noKvintet.leftNotice` is shown; add `test_home_forming_links_to_the_kvintet_page` (Home forming → click "Open your kvintet" → URL `/kvintet`).
  - `test_06`: begins-page link and heading expectations go through `/kvintet`; add Home active: hero shows the last chat message and "Open chat" leads to `/kvintet/messages`.
  - `test_07`: only adjust if the tour text for Home changes; otherwise untouched.
  - `test_12`: `test_forming_kvintet_screen` and `test_kvintet_begins_and_active_screens` use `KvintetPage`; `test_join_from_the_feed_through_the_details_sheet` now lands on Home (`wait_for_heading` greeting, then hero eyebrow forming); add `test_home_swipe_deck` (phone, `scenario` with 3 forming proposals): "1 OF 3" visible, `_sweep` passes, cover fits width, swipe via `touch_path`/action chains moves to "2 OF 3", "See details" opens the sheet with Join, end card reachable.
- [ ] **Step 2:** `pnpm test:selenium test_03_home test_05_proposal_voting_and_leaving test_06_active_kvintet_and_chat test_07_product_tour` → all PASS.
- [ ] **Step 3:** `pnpm test:selenium test_12_phone_layout -k "forming or active or details_sheet or swipe_deck or page_fits"` → PASS.
- [ ] **Step 4:** If a selector or text read by `test_01`, `test_02`, `test_08`, `test_09` or `test_13` changed (grep `overview` there), run exactly those tests too; otherwise do not.
- [ ] **Step 5:** Commit `test(selenium): Home teaser, /kvintet page and the swipe deck`.

### Task 12: Docs and final checks

**Files:** Modify `docs/ARCHITECTURE.md`, README note if routes are listed.

- [ ] **Step 1:** `docs/ARCHITECTURE.md`: Home is a teaser, `/kvintet` holds vote/leave/members/icebreaker, "Kvintet" header item for members, the Common time grid is the cross product of the independent availability flags (per-slot overlap would need a data-model change), left notice lives in the query cache.
- [ ] **Step 2:** `pnpm check-all` → exits 0.
- [ ] **Step 3:** Compare each Home state against its Figma frame (screenshots via the Figma tools; dark variants via the dark node ids in the #170 comments) and fix drift; note the two missing illustrations (profile-not-finished, error) in the PR.
- [ ] **Step 4:** Commit `docs(home): architecture notes`. Open the PR only when asked: base `feat/173-feed-redesign`, body "Closes #170, closes #194", comment on #194 that per-slot overlap needs a data-model change.
