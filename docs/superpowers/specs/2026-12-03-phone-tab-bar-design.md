# Phone bottom tab bar (#197)

Implement the Figma bottom tab bar (file _Kvintet – wireframy a sitemapa_, page `Design_Complete_Sprint_4_Michal`, `Bottom tab bar` in every phone frame of the #197 comment).

## Base

Branch `feat/197-phone-tab-bar` from `feat/174-175-kvintet-pages` (PR #237), which created the `/kvintet` page the Kvintet tab points to. The PR targets that branch.

## Goals

Below 768 px an onboarded person navigates with a bar (Home, Kvintet if in a kvintet, Feed, Profile). The unread chat badge is on Kvintet. Nothing the hamburger or footer held becomes unreachable. Desktop unchanged.

## Non-goals

Restyling the pages themselves (M11 profile and others). Any backend change or new poll.

## Approaches

1. **`SiteHeader` renders the bar, one CSS variable makes room (chosen).** It already has the data and is on every page that needs the bar.
2. A `SiteLayout` wrapper with a bar slot on `PageLayout`: DOM order matches the screen, but every route changes.

## Decisions (user)

1. The menu's items move to a Settings section on the profile page; the header avatar links there. Figma has no signed-in phone menu.
2. No footer beside the bar; its links join Settings.
3. Public pages show the bar too, with no tab current.
4. Feed stays in the bar for members, faded; a tap says why.
5. The chat fills the space between header and bar; the bar hides while the keyboard is open.
6. The tour still ends at the header avatar; on a phone it says the replay is on the profile.

## Decisions (builder)

- Not yet onboarded and onboarding keep the hamburger. While the profile loads neither shows; if it fails, the hamburger.
- The keyboard is detected from the visual viewport, not from focus, so tapping Send moves nothing under the finger.
- The English tab says "Feed" (Figma), the Czech one "Kvintety".
