# Selenium end-to-end tests

Browser tests (Python, pytest, Selenium, headless Chrome) that click through the running app:
registration, onboarding, the feed, voting, leaving, chat, profile, account deletion, the admin
overview, the landing page, public pages and the privacy notice, on a desktop and on phones.

## Run

The app must be running (`pnpm dev`) with the sign-in rate limit off. The suite signs in
far more often than the 10-per-minute limit allows:

```shell
# apps/backend/.env (restart the backend after changing it)
NODE_ENV=development     # the flag is honoured only in development and test
DISABLE_RATE_LIMIT=true
```

Then:

`pnpm test:selenium` and `pnpm test:ios` run `tests_selenium/run.sh` on macOS and Linux and
`tests_selenium\run.bat` on Windows (`launch.cjs` picks one). Name tests as bare words (any part
of the test, class or file name), then any pytest options.

```shell
pnpm test:selenium:setup   # once: creates .venv and installs requirements.txt
pnpm test:selenium         # the whole suite, about 10 minutes

pnpm test:selenium chat                       # only tests whose name contains "chat"
pnpm test:selenium mascot video               # several names: either one
pnpm test:selenium test_05_proposal_voting_and_leaving.py   # one file
pnpm test:selenium chat -x                    # options after the names go to pytest
HEADED=1 pnpm test:selenium onboarding        # watch the browser
pnpm test:selenium -m mobile                  # only the phone tests (any file)
pnpm test:selenium -m "not mobile"            # everything else
```

You need Google Chrome. Selenium Manager downloads a matching chromedriver by itself.

On Windows the same `pnpm` commands work (Python 3 from python.org, with the `py` launcher, and
Google Chrome). Set environment variables first instead of in front of the command:
`set HEADED=1` in cmd, `$env:HEADED = "1"` in PowerShell. The iOS Safari tests need macOS.
To test another instance (say a second worktree on other ports), set `FRONTEND_URL` and
`BACKEND_URL`, e.g. `FRONTEND_URL=http://localhost:3171 BACKEND_URL=http://localhost:4171`.
When a test fails, a screenshot of its browser is saved to `tests_selenium/artifacts/` (ignored by git).

## In CI

`.github/workflows/selenium.yml` runs the suite (without the iOS tests) on every pull request,
when it is opened and on every push to it. It starts Postgres, migrates and seeds it, starts both
apps from the `.env.example` files and runs `pnpm test:selenium` headless.

- **On demand:** Actions → _Selenium_ → _Run workflow_, on any branch. _Tests_ takes the same
  names or files as `pnpm test:selenium` (`chat test_04_kvintet_feed_and_creation.py`; empty runs
  everything), _pytest args_ any options (`-m mobile`, `-x`).
- **Retry of flaky tests:** when 1–19 tests fail, only those run once more (`pytest --lf`). The job
  passes if they pass then; the run's summary lists them as flaky, so fix them anyway. 20 or more
  failures, or a failure before any test ran, fail the job without a retry.
- **When it fails,** the screenshots and the server logs are attached to the run as the
  `selenium-artifacts` artifact.

Before the tests start, a preflight check stops the run with a hint if the app is not up, the
rate limit is still on, or the seeded demo users are no longer in their seeded state
(fix that with `pnpm backend seed`).

## How the suite is built

- **Test data never leaks between runs.** Tests that change state (start, join, vote, leave,
  chat, delete) do it with fresh users the `scenario` fixture creates through the API
  (`helpers/scenarios.py`), and it deletes them after the test. Seeded demo users are only
  read (`user_no_kvintet`, `user_active_kvintet`, `user_admin`); never change them in a test.
- **Sign-in is a fixture.** `login_as(user_or_api_client)` signs in through the API and puts the
  BetterAuth session cookie in the browser, so only `test_01` goes through the login form.
  `fresh_user` gives a new onboarded user who is already signed in.
- **Text comes from the translation files.** Selectors that match visible text use
  `t("group.key")` from `helpers/i18n.py`, which reads `apps/frontend/src/i18n/locales/cs.json`.
  A copy change does not break the suite; a renamed key fails loudly with `Missing translation key`.
  Elsewhere, selectors use stable attributes: `name`, `href`, `role`, `aria-*`, `data-slot`.
- **Page objects** in `pages/` hold the selectors; tests read as user steps.

## Phone layout tests (`test_12_phone_layout.py`)

Each one runs on every phone in `conftest.PHONES` (320x568 and 390x844) with touch emulation.
They check that controls are **tappable**: after scrolling a control into view the way a user
would (including out from under the sticky header), it is fully inside the visible area and
`elementFromPoint` at its middle and corners hits the control itself, not the header, the
mascot, a sheet or anything else. Sweeps check every control on a screen at once and also
fail on horizontal scrolling.

**The keyboard is simulated.** Headless Chrome has no on-screen keyboard, so
`helpers/mobile.py` fakes one the way iOS Safari and Android Chrome report it: focusing a text
field shrinks `window.visualViewport` by 300px (the layout viewport stays full height), and the
visible part can scroll and pan like on a phone. The app's own keyboard handling
(`useVisualViewportVars`, which lifts bottom sheets above the keyboard) reacts to it, so the
tests check the real behaviour: sheets ride above the keyboard, and submit buttons can be
reached while typing. It is a model of a phone, not a phone. Check new keyboard-heavy screens
on a real device once.

`TestTheLayoutChecksCatchProblems` breaks a page on purpose (a covering element, a button under
the keyboard, an overly wide element) to prove the checks can fail.

## Real iOS Safari (`test_13_ios_keyboard.py`, `test_16_ios_layout_and_gestures.py`, opt-in)

These run in real Safari on the iOS Simulator. `test_13` covers Apple's own keyboard: sign-in,
sign-up, the start-kvintet sheet (#115), chat and the onboarding note. `test_16` covers the phone
screens: every control on screen and uncovered, the tab bar and sheets docked where Safari really
shows the page, real taps on tabs, sheets, the poll and the tour, and real swipes (sheet dismiss,
the home deck, scrolling inside a sheet). They are skipped unless you ask for them, because the
simulator is heavy (about 2–3 GB of RAM):

```shell
sudo xcodebuild -runFirstLaunch   # once per Xcode install, needs your password
pnpm test:ios:setup               # once: Appium 3.9 + XCUITest driver into ~/.appium-kvintet
pnpm test:ios                     # boots an iPhone simulator; first run also builds WebDriverAgent
pnpm test:ios sheet_rides chat    # only the iOS tests whose name contains either
```

Needs Xcode with an iOS Simulator runtime. `IOS_DEVICE="iPhone 17 Pro"` picks another simulator.
Every test records the simulator screen and saves screenshots to `tests_selenium/artifacts/ios/`.
Shut the simulator down afterwards with `xcrun simctl shutdown all`.

What is special about real Safari, all handled in `helpers/ios.py`:

- Fields are tapped with real touches at their true screen position. Safari draws the page
  below the status bar, so the offset is calibrated against the text fields iOS reports (on a
  page without one, against a throwaway field). A tap that would land outside the page, on
  Safari's own bars, fails instead: it would leave Safari editing its address for the next test.
- iOS 26 Safari shrinks `innerHeight` with the keyboard, yet keeps the document as tall as the
  full screen. So `innerHeight` cannot tell whether the keyboard is open, and a full-height page
  can be left scrolled by the keyboard's height.
- iOS's "Save password?" sheet appears after a sign-in and blocks taps; the tests answer
  "Never for this website".
- In a sign-up password field (`new-password`), the simulator shows no keyboard, because iOS
  wants to offer a Keychain password instead. The sign-up test fills those without the keyboard;
  the sign-in test covers typing a password with the keyboard up.
- iOS blanks the keyboard in screenshots while a password field has focus. That is iOS privacy,
  not a test problem.

The dev server's vite-plugin-checker badge is hidden in every test browser. It is dev tooling,
and it would otherwise cover the bottom-left corner.

| File                                       | Covers                                                                                                                 |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| `test_01_auth_and_registration.py`         | Sign-up validation and consent, duplicate e-mail, sign in/out, route protection                                        |
| `test_02_onboarding.py`                    | The whole wizard, required answers, tags, Back, map pin (#116), unfinished-profile gate (#117)                         |
| `test_03_home.py`                          | Home's heading in every state, no date above it (#161); members on a phone (#148)                                      |
| `test_04_kvintet_feed_and_creation.py`     | Feed cards, category filter, empty state, join, start a kvintet, description length (#154), 1-3 categories (#118)      |
| `test_05_proposal_voting_and_leaving.py`   | Voting rules, last vote starts the kvintet, vote reset on join, leaving, last member leaving (#124)                    |
| `test_06_active_kvintet_and_chat.py`       | 'Kvintet begins', names revealed, chat send/receive/poll, whitespace, HTML escaping, access                            |
| `test_07_product_tour.py`                  | First-visit tour (#111), replay from the user menu (#151) and the phone menu (#147)                                    |
| `test_08_profile_and_account.py`           | Profile answers and radius (#119), Edit round trip (#152), account deletion (#65)                                      |
| `test_09_admin_dashboard.py`               | Pilot overview, numbers match the API, admin-only access (#112), layout of the numbers (#162), admin phone menu (#159) |
| `test_10_landing_page.py`                  | Hero and calls to action, mascot leaves with the page (#158), animation tags (#160), product video (#128/#163)         |
| `test_11_info_pages_theme_and_language.py` | Info pages, 404, theme, language, the public phone menu                                                                |
| `test_12_phone_layout.py`                  | Phone layout: every screen, menus, bottom sheets and swipe (#113), keyboard (#115), chat, tour                         |
| `test_13_ios_keyboard.py`                  | Opt-in: the real iOS keyboard in Safari on the iOS Simulator (sign-in, sign-up, start sheet, chat, note)               |
| `test_16_ios_layout_and_gestures.py`       | Opt-in: phone screens, tab bar, sheets, real taps and swipes in Safari on the iOS Simulator                            |
| `test_14_privacy_and_data_request.py`      | "Your data" on the profile, the privacy notice and its links, no export endpoint; desktop and phones (#178)            |
