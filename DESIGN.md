# Design contract

Read this before writing or changing any UI — human or agent.

These are rules, not suggestions. When a rule and a "nicer looking" idea disagree, the rule wins. Consistency across every screen beats a clever one.

`src/components/ui/**` is vendored shadcn — treat it as a third-party kit and restyle via tokens rather than rewriting it.

**Tokens live in `apps/frontend/src/styles/global.css`.** That file is the only source of truth for colour, type, radius and shadows, and mirrors the Figma file's variables (`Design_MVP`). This file says how to _use_ them.

The app has **two themes: light and dark**, switched in the header (`ThemeSwitcher`, state in `lib/theme.ts`). Both are defined by the same token names: `:root` holds light, `.dark` holds dark, and the Figma `[Tmavý]` frames are the reference. **Never write `dark:` colour overrides in feature code**: a semantic class (`bg-card`, `text-muted-foreground`) already follows the theme. The only exception is assets with baked-in colours (SVGs), which use `ThemedImage` with a `-dark` file.

## Colour

- **Never hardcode a colour.** No `#hex`, no `bg-blue-500`, no `rgb()`. Use the semantic classes only: `bg-background`, `text-foreground`, `text-muted-foreground`, `bg-card`, `bg-primary`, `bg-secondary`, `border-border`, `bg-destructive`.
- **`primary` is for actions, not decoration.** One primary button per view. Everything else is `outline`, `ghost` or a plain link.
- **`destructive` only for destructive actions and errors.** Never for emphasis.
- **`accent` is a hover/active surface, not a brand colour.** It tints menu items and outline and ghost buttons on hover, so it must stay quiet, but still show on both `background` and `card`. Every enabled button shows the pointer cursor (a base rule in `global.css`); do not add `cursor-pointer` to buttons. The brand colour is `primary`.
- Text has three levels: `text-foreground` (ink-900: headings, labels, input values), `text-body` (ink-700: running copy) and `text-muted-foreground` (ink-500: hints, captions, meta). There is no fourth level.
- `background` is the paper colour of every page; `secondary`/`muted` (paper-100) is the only other surface tone.
- `ok` on `ok-soft` is a partner's offer, an agreed place and an active partner (#293), and a confirmed or active status (student, subscription). Not for actions.
- **A paid suggestion always says so.** A partner venue carries the "Partner" pill wherever it appears, and the tip and the chat card say in words that it is paid.

## Layout

- **Cards are for separable items in a list** — an offer, a search result, a product. They are not page sections and not layout tools.
- **Six exceptions, all from the Figma.** (A1 / M1) The landing hero puts its illustration, the animated ring of five blobatars, in a framed card (`bg-stage`), on desktop and phone. (B1–B3) In the onboarding form each question is one card on `background`; such a card holds a single question and never another card. (A5) On "How Kvintet works" each of the four steps is one card. (KP1, KP2) On the kvintet page the cover with the title, the members, the vote or the chat, the common time, "Where to meet" (#293) and "For the group" are one card each; none holds another card. (G1) On the admin overview each stat tile, the funnel, the kvintet list, the partner venues, the free-month links and the payment demo are one card on `background`; on the partner venue form (G4) each section is one card, with the preview of the tip beside them. The discount screen (V4m) is one card like a ticket: a 2px `ok` edge only while the discount works. (S5–S8, B1) On the profile each section you can edit, the student status and the subscription are one card; the last two are `StatusCard`, with a status pill beside the title, and the subscription card is `destructive-soft` without a border only after a failed payment.
- **Never nest a card inside a card.** If content needs grouping inside a card, use spacing and a hairline divider.
- **A page is not a card.** Page content sits on `background` in a centred column (`max-w-105` for the sign-in form, which from `lg` up has a kvintet cover and caption beside it (Figma A3), `max-w-120` for other forms, `max-w-160` for the onboarding steps, `max-w-180` for the community rules, `max-w-2xl` for reading, `max-w-4xl` for wide layouts), not inside a floating panel.
- **One pinned call to action, on the landing page only** (M1b, below `md`): once the hero's buttons scroll under the header, a bar with the same button sticks to the bottom edge. It is `sticky`, not `fixed`, so it comes to rest above the footer instead of covering it, and it floats, so it may cast a shadow. With the phone's tab bar it sticks above the bar. The closing sign-up block under the product video is therefore left out below `md`, so the same button is not offered twice.
- **Every page keeps the app chrome.** The header and footer (`PageLayout`) are present on every route, including login and sign-up. Pages never render as standalone islands. The one exception is the footer on a phone with the bottom tab bar (see Navigation on a phone).
- **Long text on the kvintet page is clamped** (Figma rules board): the title at 2 lines (3 on a phone), a member's name at 1, roles at 2. Use `ClampedText`: only when something is cut, hover or a tap shows the rest.
- **A member's topics are three labelled chip rows** (`MemberTags`): Teaches (highlight chips), Wants to learn (outline), Interests (filled `secondary`). A row shows three tags and a "+N" button that opens only that row, in place, with "Show less"; no inner scroll. An empty category is left out, a member with none reads "No topics yet". A tag never wraps inside its chip. The label is beside the chips from `lg`, above them below it.
- Forbidden by default: the centred-hero-plus-three-feature-cards layout, carousels, and any section whose only purpose is to look full. One exception from the Figma (M4): on a phone, Home without a kvintet is a swipe deck of the kvintets that fit you, one card at a time. On Home the hero (H2, H1, H6 and the forming/active frames) is one card with its picture bleeding to the edge, and what sits under it (`InfoBlocks`) is a row of hairline-separated blocks, never cards.

## Navigation on a phone

- **Below `md`, an onboarded person gets the bottom tab bar** (`components/TabBar/BottomTabBar.tsx`, Figma `Bottom tab bar`) on every page: Home, Feed, Profile; in a kvintet: Home, Kvintet, Chat (with the unread badge; faded, with the reason on tap, while the kvintet is forming), Profile. Signed out, not yet onboarded and in onboarding the hamburger stays. Desktop is unchanged.
- **The bar** is fixed, on `card` with a hairline on top, no shadow; the current tab has a `highlight-soft` pill behind its icon. It hides while the keyboard is open. A tab that cannot be used (Feed for a member) stays in place, faded, and says why in a toast when tapped.
- **Make room with `--tab-bar-h`**, never a hard-coded height: `PageLayout` pads by it and the full-height chat subtracts it. It is 0 without a bar.
- **There is no menu and no footer beside the bar.** The header keeps the logo and the avatar, which links to the profile; what the menu and footer held is the Settings section there (`PhoneSettings`). Anything new that would go into the menu goes there too.

## Spacing

Use the scale only: `0.75, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 9, 10, 12, 14, 16, 22, 24, 28, 40` (Tailwind units — 4px…160px; the half steps, 0.75 and 5, 7, 9, 10, 22, 28, 40 come from the Figma). No arbitrary values like `p-[13px]`. Related things get `gap-2`/`gap-3`; fields in a form get `gap-5`; separate blocks get `gap-6`/`gap-8`.

## Type

- One `h1` per page. Headings step down without skipping.
- Three families: **Newsreader** (`font-serif`, headings and the logo; `h1`–`h3` get it from the base layer), **Source Sans 3** (`font-sans`, everything else) and **IBM Plex Mono** (`font-mono`, meta labels only).
- Sizes come from the scale: `text-sm` hints, `text-label` (15px, semibold) buttons and form labels, `text-base` body, `text-lg` lead text, `text-subheading` (21px) item titles, `text-heading` (28px) section titles, `text-title` (40px) page titles, `text-display` (56px, `text-display-mobile` 44px on a phone) the landing headline only. Forms and reading pages (sign in, community rules) use the smaller Figma `C/h1`: `text-h1-mobile md:text-h1` (27px / 32px) for the `h1`, `text-compact md:text-lead` (15px / 17px) under it, and `text-h3` (17px) for a short block title. Letter-spacing is part of the size token; do not add `tracking-*` to headings.
- Sentence case everywhere. No ALL CAPS except the one meta label style: `font-mono text-xs uppercase tracking-meta text-muted-foreground`, used for dates, step numbers and the footer line.
- One italic accent word per hero or greeting at most (`<em>` inside an `h1`).

## Surfaces

- **Borders are hairlines**: `border border-border`. One border, not two adjacent ones.
- **Shadows are rare.** Only for things that genuinely float above the page — dropdowns, dialogs, toasts. Cards and inputs do not get shadows.
- Radius comes from the token: `rounded-md` (2px) for buttons, `rounded-lg` (4px) for inputs, alerts and cards, `rounded-full` for tags. Never mix radii in one component.

## Forms

- Every input has a visible `<label>`. Placeholders are examples, never labels.
- Validation runs client-side _and_ server-side. The client message appears under the field.
- The submit button shows a pending state and is disabled while submitting.
- Never disable a submit button just because the form is untouched — let the user try and show them what's wrong.

## People are blobatars

Kvintet shows no photos, so every person is represented by a generated avatar from [blobatar](https://blobatar.dev): the same string always renders the same creature, with nothing stored or uploaded. Use `Blobatar` from `@/components/ui/blobatar` wherever a person appears (chat messages, member lists, kvintet cards) — never initials, stock icons or a hand-rolled avatar.

- **Seed:** the user's `username`, falling back to `id` when there is none. Use the same seed everywhere, or one person turns into two faces. Never seed from the e-mail (it is private). The exception is a person who is not in your group yet: their face is seeded by an opaque seat or membership value, so it never reveals who they are.
- **Three states, one meaning each**:
  - **Grey** — not met yet. Anyone outside your group: the feed, kvintet cards, "who's here" before the kvintet starts.
  - **Colour** (`Blobatar`) — you, and your group once it has started.
  - **Dashed circle** — a seat nobody has taken. Never a "+" or an empty avatar.
- **A kvintet is a group of five seats, never a number.** One shared component (`KvintetSeats`) draws it, as a compact row (cards) or as a ring (seats scale with the container). Its default geometry is Figma K3/M9: seats 27 % of the width on a ring of radius 36.5 % (96 px / 130 px at 356 px wide, 72 px / 100 px at 272 px), with the name directly under the seat. Members first, free seats after, always five in total.
- **Sizes** come from the Figma, so pick the one for the job rather than a new value:

  | Use                                               | Size   | Class     |
  | ------------------------------------------------- | ------ | --------- |
  | Inline, in a chip or tile                         | 24 px  | `size-6`  |
  | Compact list ("who's here"), last message on home | 32 px  | `size-8`  |
  | Chat message, seats in a kvintet card on home     | 36 px  | `size-9`  |
  | Member row on the kvintet page, "Kvintet begins"  | 40 px  | `size-10` |
  | Header of the "Start a kvintet" dialog            | 44 px  | `size-11` |
  | Member row in the feed, nav bar, mobile menu      | 48 px  | `size-12` |
  | Student code dialog (44 px on a phone)            | 52 px  | `size-13` |
  | Page title accent (onboarding), empty-state group | 56 px  | `size-14` |
  | Profile header                                    | 96 px  | `size-24` |
  | Home "finish your profile"                        | 112 px | `size-28` |
  | Sign-up preview                                   | 160 px | `size-40` |

- **Animate wherever it is affordable, and follow the mouse.** A blobatar that looks back at you is the point of the app, so give every avatar the eyes-follow-the-cursor motion unless the cost below rules it out. A static blobatar is one `<img>`; an animated one is ~12 SVG nodes, and every animated avatar runs its own gaze driver (its own `pointermove`, `scroll` and `resize` listeners and a frame loop). That is cheap for a handful and wasteful for dozens, so there are two modes, plus one special case:
  - **`always`** (`GazeBlobatar`, `animate="always"`) for one large avatar or one group of five: sign-up preview, profile header, the best-match cover on Home, your kvintet's cover, the cover beside the desktop sign-in form and "Kvintet begins". Keep it to about ten on screen at once.
  - **`hover`** for everything that comes in a list: chat messages, feed and "who's here" rows, kvintet cards. It is a static `Blobatar` that becomes animated only while the mouse is over it, so a list of any length costs one driver at a time. Never `always` in a list.
  - **Nav bar:** the one avatar that is always on screen is a single `GazeBlobatar` with `animate="hover"` (it idles only while hovered) and a larger `travel`.
  - Both switch themselves off for `prefers-reduced-motion` and on touch. The ~10 and "a list" thresholds are judgement, not measurements: if a profile of a real screen shows jank, move that screen from `always` to `hover`, and write the screen here.
- **Decorative by default** (no alt text) because the name is written next to it. If an avatar stands alone, pass `blobatar={{ title: name }}`.
- **Tests:** jsdom lacks `matchMedia`/`ResizeObserver`, so a test that renders `GazeBlobatar` mocks `@blobatar/react/gaze` (see `SignUpForm.test.tsx`).

## Onboarding

A conversation, not a form (Figma #126): **one question per page**, eleven pages in three steps (`features/profile/lib/onboardingPages.ts` is the one list of them). At the top the person's own avatar (96px) with the question in its speech bubble (title, and a hint under it); the answers right below it; Back / Continue under the answers. The column is 640px, centred.

- **No cards and no frames.** Answers are soft shapes: a **chip** (a field of work, a topic: white with an edge, chosen = `highlight-soft` with a `highlight` edge and text) or a **tile** (one answer of a list: white, no edge, `rounded-2xl`, chosen = `highlight-soft`; a 22px indicator, a square for "as many as you like" and a round one for "pick one"). The search fields and the note are white with no edge. All of it is in `lib/optionStyles.ts`.
- **A missing required answer** (role, days, time of day, place, frequency) is not a red frame: the bubble's hint becomes red text, the same is said once more in red next to Continue, and the avatar shakes its head once. It goes away as soon as the person answers. The pages that ask nothing (topics, expectations, the note) can be left empty.
- **The avatar and its question are sticky** under the header, so on a long page (many topics, the map) they stay in view while the answers scroll.
- **On a phone** (Figma M3…M17d, below `md`) it is the same page, tighter: a 60px avatar, a 17px title, the guide still sticky (once stuck under the header, its bubble shrinks to the title alone, so it covers little of the answers; a red hint stays), chips and tiles at full width, a 200px map. Back and Continue sit in one row under the answers (not pinned to the bottom); the "change it any time" note is hidden, and a save error moves above the buttons.
- **Progress**: the name of the step (a green tick on the summary) and one bar per step that fills per question. The header keeps "Step N of 3". There is no second "2 / 4" counter next to it: two counters on one screen read as a contradiction.
- **Each Continue saves** that page's answers, so a reload, Back or an edit from the profile page keeps them. Step 1 ends with a summary (Edit goes back to a question), and the avatar is happy there.
- **The avatar** is the mascot while the tour runs (its overlay stands on the avatar's spot, so after "Done" it can fly on to Home) and the page's own face otherwise, as on a repeat of onboarding. It shows the same expression and shake either way (`MascotFace`).

## The mascot

One yellow blobatar, seed `jana` (the "you" of the landing animation), guides a new person: it sits on the corner of "Create account", flies to the avatar slot on sign-up, turns into that person's own avatar as the username is typed, is the avatar at the top of every onboarding page (see Onboarding), then walks Home and the feed, and finally flies into the header avatar. Everything lives in `components/Mascot/`; the tour is `app/tour/`.

- **One mascot at a time.** It is a single overlay above the router (`z-45`: over the header, under dialogs and menus). A page never draws its own: it declares a place with `useMascotAnchor(id)` and asks for the stage with `useMascotStage({ anchorId, seed?, expression?, shakeKey?, bubble? })` (memoize it). Leave out `seed` for the yellow mascot; give a person's seed and it cross-fades into that face (it cannot morph between two seeds). While the mascot is on screen as a person, every other copy of that person's avatar steps aside (`invisible`, not removed): the header avatar (and, in onboarding, the avatar's own spot, which the mascot stands on).
- **It never rides over the header.** An anchor that scrolls under the sticky header takes the mascot out of sight with it; only an anchor inside the header shows it there. A sticky anchor (`data-mascot-sticky`, as the pinned sign-up avatar has) instead stays just under the header while its holder is on screen.
- **The bubble covers nothing.** On landing it shows only while the button or the mascot is hovered or focused, below the mascot (above it on a phone, where below would cover the sign-in button), and takes no clicks; where there is nothing to hover with (a phone) it shows for four seconds when the page opens and after a tap. On sign-up it sits in room the page reserved (`MascotBubbleSlot`, named by `bubble.slotId`). It is as wide as its text and appears once the mascot has landed.
- **Sign-up on a phone.** The avatar stays pinned, small and silent, under the header while the form scrolls, so the face changing with the username stays in view.
- **The cross.** On Home and the feed it ends the tour: the mascot flies to the header, says where the tour can be replayed, and the tour is saved as done at that moment (`tourCompletedAt`), not at "Done". A replay writes nothing. It is in the avatar menu, and on a phone with the tab bar on the profile page, which is what the mascot says there (`tour.headerPhone`).
- **It looks away from a password.** While a password field has focus on sign-up its eyes shut (`isEyesClosed`, the `sleepy` pose) and look the other way from the cursor.
- **Words and motion.** The face is `aria-hidden`; the words are `role="status"`. Copy comes from `landing.mascot.*`, `auth.mascot.*` and `tour.*`, in the first person, and never names the mascot. Movement is a spring flight with `motion`; under `prefers-reduced-motion` it only appears on its target.

## Modals

- **One component.** Every modal is `Dialog` + `DialogContent` from `components/ui/dialog.tsx`, with `isBottomSheet`: a centred dialog from `sm` up, a bottom sheet on a phone. Do not hand-roll an overlay, and do not use `Sheet` for a new modal.
- **A modal on a phone can always be swiped down to close.** `isBottomSheet` does it. A swipe that starts on the handle always works; elsewhere it works when the content is scrolled to the top, and never from a text field or a slider, which keep their own gestures.
- **The page stays visible above it.** A sheet is at most 88 % of the visible height, so it reads as something stacked on the screen. A taller one scrolls inside; when it has a main action, only the body scrolls and the footer with the action stays put (see `KvintetDetailsDialog`).
- **Leave the sheet's phone layout alone.** The handle is sticky at the very top, so do not add top padding on a phone (`max-sm:pt-*`) or override its height there.
- **The one other overlay is the phone menu** (`components/Header/MobileMenu.tsx`, a full-height `Sheet` from the top, only where there is no bottom tab bar). It closes with the same swipe through `lib/useSwipeDownDismiss.ts`; anything else that has to be a `Sheet` on a phone uses that hook too.
- A dropdown, a select list or a tooltip is not a modal.

## Every list has three states

Loading, empty, and error — all three, always. An empty list renders an empty state with one sentence saying what would appear here, not a blank area. An error renders the message and a way to retry.

Data refreshes itself: refetch when the tab regains focus, and invalidate the query after a mutation. A manual "reload" button in normal UI means one of those is missing — retry belongs in the error state only.

## Accessibility (the floor, not the ceiling)

- Buttons are `<button>`, links are `<a>`/`<Link>`. Never a `div` with `onClick`.
- Every icon-only control has an `aria-label`.
- Focus rings are never removed. If you restyle focus, it must stay clearly visible.
- Text contrast at least 4.5:1 — the tokens are chosen to satisfy this; hardcoded colours are how you break it. One known exception, kept to match the Figma: in the light theme the status pills `ok` on `ok-soft` (3.7:1) and `destructive` on `destructive-soft` (4.1:1). The sentence under the pill always says the same in a colour that passes, so never let such a pill be the only place a status is written. The error `Alert` and the venue pills already use these pairs; do not add new uses.

## Words

The UI uses one name for one thing, in every locale file (`cs.json`, `en.json`).

| Thing                              | English              | Czech               | Never                                |
| ---------------------------------- | -------------------- | ------------------- | ------------------------------------ |
| A group of up to five people       | kvintet / kvintets   | kvintet / kvintety  | proposal, návrh, table               |
| A kvintet that has not started yet | is forming           | se skládá           | open proposal                        |
| A kvintet that has started         | starts / has started | začne / začal       | is formed, vznikne, active (in text) |
| Starting with three or four people | vote to start        | hlasovat pro start  | —                                    |
| A free place in a kvintet          | free seat / Free     | volné místo / Volné | spot                                 |
| The rules everyone agrees to       | community rules      | pravidla komunity   | code of conduct, kodex               |
| What a member can help others with | Teaches              | Poradí s            | Učí                                  |
| What a member wants to learn       | Wants to learn       | Chce se naučit      | —                                    |

"Group" / "skupina" appears only in fixed phrases about the people in a kvintet ("group chat", "message the group", "tip for the group"), never as another name for the kvintet. Every screen says in one or two plain sentences what it is for and what to do next; error and empty states say what happened and what to do, with the words above.

## When you are unsure

Prefer less: fewer borders, fewer boxes, fewer font sizes, more whitespace. If a screen feels plain, the fix is usually better spacing and clearer hierarchy, not another container.

## Extending this file

When a code review keeps repeating the same UI feedback, add it here as a rule. That is the point of the file: expectations live in the repo, not in someone's head.
