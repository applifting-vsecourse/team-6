"""The phone screens and gestures in real Safari on the iOS Simulator.

Opt-in: `pnpm test:ios` (pytest --ios). test_12 checks the phone layout in Chrome's phone
emulation, where swipes and taps are synthesized and Safari's own bars do not exist. Here the
same screens run in real mobile Safari, and what a finger does is done by iOS itself:

- every control is on screen and nothing covers it, measured against Safari's real visual
  viewport (helpers/mobile.py's sweep, with the probe from helpers/ios.py);
- the fixed bars and sheets sit where Safari really shows them, and a real tap on them lands
  (not on Safari's floating toolbar or on something drawn over them);
- swipes (sheet dismiss, the home deck) are real touch gestures, so iOS's own scrolling and
  rubber-banding take part.

Every test is recorded to tests_selenium/artifacts/ios/<test>.mp4, with screenshots.
"""

import time

import pytest
from selenium.webdriver.common.by import By

from ..helpers import ios, mobile
from ..helpers.api_client import create_onboarded_user
from ..helpers.i18n import t, xp
from ..helpers.test_data import FRONTEND_URL, in_days
from ..pages.base_page import DIALOG, BasePage, button
from ..pages.chat_page import ChatPage
from ..pages.tour import Tour

pytestmark = pytest.mark.ios

TAB_BAR = BasePage.TAB_BAR
MENU_BUTTON = BasePage.MENU_BUTTON


def _sweep(drv, scope=None, skip=()):
    ios.install_viewport_probe(drv)
    mobile.assert_no_horizontal_scroll(drv)
    mobile.assert_all_controls_tappable(drv, scope, skip)


def _visible_dialog(drv):
    return BasePage(drv, timeout=15).find_visible(By.XPATH, DIALOG)


def _dialog_open(drv, timeout=1.5):
    return BasePage(drv).is_visible(By.XPATH, DIALOG, timeout=timeout)


def _wait_dialog_gone(drv):
    BasePage(drv, timeout=10).wait_until_gone(By.XPATH, DIALOG)


def _sheet_handle(drv):
    return drv.find_element(By.XPATH, f"{DIALOG}//*[@data-sheet-handle]")


def _visible_height(drv):
    return drv.execute_script("return window.visualViewport.height")


def _tab(href):
    return (By.CSS_SELECTOR, f"nav[data-tab-bar] a[href='{href}']")


def _current_tab(drv):
    href = BasePage(drv).find_visible(By.CSS_SELECTOR, "nav[data-tab-bar] [aria-current]").get_dom_attribute("href")
    return href.replace(FRONTEND_URL, "", 1)  # Safari reports the full URL


def _assert_docked_to_bottom(drv, bar, label):
    """A fixed bottom bar ends exactly where Safari's visible area ends: not under the toolbar, no gap."""
    ios.install_viewport_probe(drv)
    bottom = mobile.rect(drv, bar)["bottom"]
    visible = _visible_height(drv)
    assert abs(bottom - visible) <= 1, f"{label} ends at y={bottom:.0f}, Safari shows the page down to y={visible:.0f}"


def _settled(drv):
    time.sleep(0.8)
    ios.dismiss_system_prompts(drv)
    ios.install_viewport_probe(drv)


@pytest.fixture
def signed_in(ios_safari, scenario):
    """Safari signed in as a fresh onboarded user with no kvintet. Returns (driver, api)."""
    _, api = scenario.user("py-ios-ui")
    ios.sign_in(ios_safari, api)
    return ios_safari, api


@pytest.fixture
def member(ios_safari, scenario):
    """Safari signed in as a member of an active kvintet who has seen its start. Returns (driver, people)."""
    _, proposal, people = scenario.active_kvintet("py-ios-member")
    api = people[0][1]
    api.session.post(api._url("/kvintets/mine/begins-seen"))
    ios.sign_in(ios_safari, api)
    return ios_safari, proposal, people


# --- public screens ---------------------------------------------------------------------------


class TestPublicScreensInSafari:
    @pytest.mark.parametrize("path", ["/", "/login", "/signup", "/how-it-works", "/code-of-conduct", "/privacy"])
    def test_page_fits_and_every_control_is_tappable(self, ios_safari, path):
        drv = ios_safari
        ios.open_page(drv, path)
        drv.recorder.shot("page")
        _sweep(drv, skip=(t("videoPlayer.play"),))

    def test_phone_menu_opens_on_a_tap_fills_the_screen_and_its_links_work(self, ios_safari):
        drv = ios_safari
        page = ios.open_page(drv, "/")
        ios.native_tap(drv, page.find_visible(*MENU_BUTTON))
        sheet = _visible_dialog(drv)
        _settled(drv)
        drv.recorder.shot("menu")

        box = mobile.rect(drv, sheet)
        assert box["top"] <= 1, f"the menu should start at the top, starts at y={box['top']:.0f}"
        assert box["bottom"] >= _visible_height(drv) - 1, "the menu should reach the bottom of what Safari shows"
        _sweep(drv, scope=sheet)

        ios.native_tap(drv, sheet.find_element(By.XPATH, ".//a[@href='/login']"))
        page.wait_for_url(r"/login", timeout=15)
        _wait_dialog_gone(drv)

    def test_a_swipe_down_closes_the_phone_menu(self, ios_safari):
        drv = ios_safari
        page = ios.open_page(drv, "/")
        ios.native_tap(drv, page.find_visible(*MENU_BUTTON))
        sheet = _visible_dialog(drv)
        _settled(drv)

        ios.swipe_down(drv, sheet, 60, from_top=80)
        assert _dialog_open(drv), "a short drag should snap the menu back, not close it"

        ios.swipe_down(drv, _visible_dialog(drv), 260, from_top=80)
        _wait_dialog_gone(drv)
        drv.recorder.shot("menu-closed")


# --- signed in: tab bar and main screens ---------------------------------------------------------


class TestSignedInScreensInSafari:
    @pytest.mark.parametrize("path", ["/overview", "/kvintet/feed", "/profile"])
    def test_page_fits_and_every_control_is_tappable(self, signed_in, path):
        drv, _ = signed_in
        ios.open_page(drv, path)
        drv.recorder.shot("page")
        _sweep(drv)

    def test_tab_bar_sits_above_safaris_toolbar_and_its_tabs_respond_to_taps(self, signed_in):
        """#197 in real Safari: the bar is docked where the page ends, and a tap on a tab navigates."""
        drv, _ = signed_in
        page = ios.open_page(drv, "/overview")
        bar = page.find_visible(*TAB_BAR)
        _assert_docked_to_bottom(drv, bar, "the tab bar")
        drv.recorder.shot("tab-bar")

        for href in ("/kvintet/feed", "/profile", "/overview"):
            ios.native_tap(drv, page.find_visible(*_tab(href)))
            page.wait_for_url(href, timeout=15)
            assert _current_tab(drv) == href, f"tapping the {href} tab should make it current"
            _assert_docked_to_bottom(drv, page.find_visible(*TAB_BAR), f"the tab bar on {href}")

    def test_tab_bar_stays_docked_after_scrolling_the_page(self, signed_in):
        """Safari's toolbar collapses as the page scrolls; the bar must follow, not float or hide."""
        drv, _ = signed_in
        page = ios.open_page(drv, "/profile")
        main = page.find_visible(By.CSS_SELECTOR, "main")
        ios.swipe_up(drv, main, 300, fy=0.3)
        _settled(drv)
        drv.recorder.shot("scrolled")
        assert drv.execute_script("return window.scrollY") > 0, "the profile should scroll on a phone"
        _assert_docked_to_bottom(drv, page.find_visible(*TAB_BAR), "the tab bar after scrolling")
        _sweep(drv, scope=page.find_visible(*TAB_BAR))

        ios.native_tap(drv, page.find_visible(*_tab("/overview")))
        page.wait_for_url(r"/overview", timeout=15)

    def test_header_avatar_opens_the_profile_on_a_tap(self, signed_in):
        drv, _ = signed_in
        page = ios.open_page(drv, "/overview")
        ios.native_tap(drv, page.find_visible(*BasePage.HEADER_AVATAR))
        page.wait_for_url(r"/profile", timeout=15)


# --- sheets -----------------------------------------------------------------------------------


class TestSheetsInSafari:
    def test_start_sheet_docks_to_the_bottom_and_a_swipe_on_the_handle_closes_it(self, signed_in):
        drv, _ = signed_in
        page = ios.open_page(drv, "/kvintet/feed")
        ios.native_tap(drv, page.find_visible(*button(t("kvintet.startOwn.button"), scope="//main")))
        sheet = _visible_dialog(drv)
        _settled(drv)
        drv.recorder.shot("sheet")

        _assert_docked_to_bottom(drv, sheet, "the start sheet")
        assert mobile.rect(drv, sheet)["top"] >= 0, "the sheet's top should be on screen"
        _sweep(drv, scope=sheet)

        ios.swipe_down(drv, _sheet_handle(drv), 60)
        assert _dialog_open(drv), "a 60px drag should snap the sheet back, not close it"
        _assert_docked_to_bottom(drv, _visible_dialog(drv), "the start sheet after snapping back")

        ios.swipe_down(drv, _sheet_handle(drv), 260)
        _wait_dialog_gone(drv)

    @pytest.mark.parametrize("from_top", [45, 200], ids=["title", "middle"])
    def test_a_swipe_down_anywhere_on_the_start_sheet_closes_it(self, signed_in, from_top):
        drv, _ = signed_in
        page = ios.open_page(drv, "/overview")
        ios.native_tap(drv, page.find_visible(*button(t("overview.noKvintet.startOwn"), scope="//main")))
        _settled(drv)

        ios.swipe_down(drv, _visible_dialog(drv), 260, from_top=from_top)
        _wait_dialog_gone(drv)

    def test_tall_details_sheet_scrolls_inside_without_moving_the_page(self, ios_safari, scenario):
        """Scrolling the sheet's body must not scroll the page under it, and the handle still closes it."""
        drv = ios_safari
        scenario.forming_kvintet(4, "py-ios-tall")
        _, api = scenario.user("py-ios-tall-me")
        ios.sign_in(drv, api)
        page = ios.open_page(drv, "/overview")
        title = page.find_visible(By.CSS_SELECTOR, "main article h2").text
        ios.native_tap(
            drv, page.find_visible(By.XPATH, f"//main//button[@aria-label={xp(t('kvintet.viewNamed', title=title))}]")
        )
        sheet = _visible_dialog(drv)
        _settled(drv)
        drv.recorder.shot("details")

        _assert_docked_to_bottom(drv, sheet, "the details sheet")
        page_scroll = drv.execute_script("return window.scrollY")
        body = drv.execute_script(
            "return [...arguments[0].querySelectorAll('*')].find(e => getComputedStyle(e).overflowY === 'auto')", sheet
        )
        assert body is not None, "the details sheet should have a scrolling body"
        ios.swipe_up(drv, body, 200, fy=0.8)
        _settled(drv)
        drv.recorder.shot("details-scrolled")
        assert drv.execute_script("return arguments[0].scrollTop", body) > 0, "a swipe up should scroll the details"
        assert drv.execute_script("return window.scrollY") == page_scroll, "the page under the sheet scrolled along"
        _assert_docked_to_bottom(drv, sheet, "the details sheet after scrolling")

        join = sheet.find_element(*button(t("kvintet.details.join"), scope="."))
        mobile.assert_tappable(drv, join, "Join, with the details scrolled")

        ios.swipe_down(drv, _sheet_handle(drv), 260)
        _wait_dialog_gone(drv)

    def test_leave_sheet_buttons_respond_to_taps(self, ios_safari, scenario):
        drv = ios_safari
        _, _, people = scenario.forming_kvintet(2, "py-ios-leave")
        api = people[0][1]
        ios.sign_in(drv, api)
        page = ios.open_page(drv, "/kvintet")
        ios.native_tap(drv, page.find_visible(*button(t("overview.forming.leaveKvintet"), scope="//main")))
        sheet = _visible_dialog(drv)
        _settled(drv)
        _assert_docked_to_bottom(drv, sheet, "the leave sheet")
        _sweep(drv, scope=sheet)

        ios.native_tap(drv, sheet.find_element(*button(t("kvintet.dialog.cancel"), scope=".")))
        _wait_dialog_gone(drv)
        assert api.get_my_kvintet().status_code == 200, "Cancel must not leave the kvintet"


# --- kvintet screens --------------------------------------------------------------------------


class TestKvintetScreensInSafari:
    def test_home_deck_moves_on_a_real_swipe(self, ios_safari, scenario):
        """#170: a real swipe left shows the next kvintet; the card never pushes the page sideways."""
        drv = ios_safari
        scenario.forming_kvintet(1, "py-ios-deck-a")
        scenario.forming_kvintet(1, "py-ios-deck-b")
        _, api = scenario.user("py-ios-deck-me")
        ios.sign_in(drv, api)
        page = ios.open_page(drv, "/overview")
        total = len(api.session.get(api._url("/kvintets/feed")).json()["items"])
        counter = (By.XPATH, "//main//p[@aria-live='polite']")
        assert page.find_visible(*counter).text == t("overview.deck.counter", current=1, total=total)
        _sweep(drv)
        drv.recorder.shot("deck")

        card = drv.find_element(By.CSS_SELECTOR, "main article")
        first = card.find_element(By.CSS_SELECTOR, "h2").text
        scroll_before = drv.execute_script("return [window.scrollX, window.scrollY]")
        ios.swipe_left(drv, card, 220)
        page.wait_for_text(t("overview.deck.counter", current=2, total=total))
        _settled(drv)
        drv.recorder.shot("deck-swiped")
        assert drv.find_element(By.CSS_SELECTOR, "main article h2").text != first
        assert drv.execute_script("return window.scrollX") == scroll_before[0], "the swipe scrolled the page sideways"
        mobile.assert_no_horizontal_scroll(drv)

        # A tap (not a swipe) on Details still opens the sheet.
        title = drv.find_element(By.CSS_SELECTOR, "main article h2").text
        ios.native_tap(
            drv, drv.find_element(By.XPATH, f"//main//button[@aria-label={xp(t('kvintet.viewNamed', title=title))}]")
        )
        _sweep(drv, scope=_visible_dialog(drv))

    def test_forming_kvintet_screen(self, ios_safari, scenario):
        drv = ios_safari
        _, _, people = scenario.forming_kvintet(3, "py-ios-forming")
        ios.sign_in(drv, people[0][1])
        page = ios.open_page(drv, "/kvintet")
        page.wait_for_text(t("overview.forming.canVoteTitle"))
        _settled(drv)
        drv.recorder.shot("forming")
        _sweep(drv)

        ios.native_tap(drv, page.find_visible(*button(t("overview.forming.voteButton"), scope="//main")))
        page.wait_for_text(t("kvintet.vote.voted"), timeout=15)

    def test_kvintet_begins_screen(self, ios_safari, scenario):
        drv = ios_safari
        _, _, people = scenario.active_kvintet("py-ios-begins")
        ios.sign_in(drv, people[0][1])
        page = BasePage(drv, timeout=20).open("/overview")
        page.wait_for_url(r"/kvintet/begins", timeout=20)
        _settled(drv)
        time.sleep(1)
        drv.recorder.shot("begins")
        _sweep(drv)

    def test_active_kvintet_and_home_screens(self, member):
        drv, proposal, _ = member
        ios.open_page(drv, "/kvintet")
        drv.recorder.shot("kvintet")
        _sweep(drv)
        page = ios.open_page(drv, "/overview", heading="main h2")
        page.wait_for_text(proposal["title"])
        _sweep(drv)

    def test_chat_fills_the_screen_and_the_tab_bar_makes_room_for_the_keyboard(self, member):
        drv, _, _ = member
        page = ios.open_page(drv, "/kvintet/messages", heading="#chat-message")
        ChatPage(drv, timeout=20).wait_loaded()
        _settled(drv)
        drv.recorder.shot("chat")
        _sweep(drv)

        bar = page.find_visible(*TAB_BAR)
        composer = page.find_visible(*ChatPage.INPUT)
        _assert_docked_to_bottom(drv, bar, "the tab bar in the chat")
        overflow = drv.execute_script("return document.documentElement.scrollHeight - window.innerHeight")
        assert overflow <= 1, f"the chat page itself should not scroll (it is {overflow}px too tall)"
        assert mobile.rect(drv, composer)["bottom"] <= mobile.rect(drv, bar)["top"] + 0.5, "the tab bar covers the composer"

        ios.tap(drv, composer)
        ios.wait_for_keyboard(drv, shown=True)
        ios.install_viewport_probe(drv)
        time.sleep(1)
        drv.recorder.shot("chat-keyboard")
        assert not bar.is_displayed(), "the tab bar should get out of the keyboard's way"
        # iOS 26 Safari scrolls for the field before the chat has resized to the keyboard; left so,
        # the title and messages go off the top and an empty gap opens under the composer.
        title = page.find(By.CSS_SELECTOR, "main h1")
        assert mobile.rect(drv, title)["top"] >= -0.5, "the chat's title went off the top with the keyboard open"
        mobile.assert_tappable(drv, composer, "the message field", reveal=False)
        gap = _visible_height(drv) - mobile.rect(drv, composer)["bottom"]
        assert gap <= 24, f"a {gap:.0f}px gap opened between the composer and the keyboard"
        mobile.assert_tappable(drv, page.find(*ChatPage.SEND), "Send, with the iOS keyboard open")

        drv.execute_script("document.activeElement && document.activeElement.blur()")
        ios.wait_for_keyboard(drv, shown=False)
        time.sleep(0.8)
        assert bar.is_displayed(), "the tab bar should come back with the keyboard gone"
        _assert_docked_to_bottom(drv, bar, "the tab bar after the keyboard closed")

    def test_date_poll_responds_to_taps(self, member):
        drv, _, people = member
        resp = people[1][1].create_poll([in_days(3), in_days(4)])
        assert resp.status_code == 201, resp.text
        page = ios.open_page(drv, "/kvintet/messages", heading="#chat-message")
        chat = ChatPage(drv, timeout=20)
        chat.wait_for_text(t("chat.poll.title"))
        _settled(drv)
        drv.recorder.shot("poll")
        _sweep(drv)

        box = chat.poll_boxes()[0]
        mobile.assert_tappable(drv, box, "poll option")
        ios.native_tap(drv, box)
        page.find_visible(By.XPATH, "(//main//*[@role='group']//*[@role='checkbox'])[1][@aria-checked='true']")

        ios.native_tap(drv, chat.find_visible(*ChatPage.FIND_DATE))
        sheet = _visible_dialog(drv)
        _settled(drv)
        drv.recorder.shot("poll-sheet")
        _assert_docked_to_bottom(drv, sheet, "the date poll sheet")
        _sweep(drv, scope=sheet)

    def test_tour_bubble_buttons_respond_to_taps(self, ios_safari, scenario):
        drv = ios_safari
        _, api = create_onboarded_user("py-ios-tour", tour_done=False)
        scenario.clients.append(api)
        ios.sign_in(drv, api)
        ios.open_page(drv, "/overview")
        tour = Tour(drv)
        tour.bubble_text()

        for step in ("next", "next", "done"):
            _settled(drv)
            bubble = drv.find_element(By.XPATH, "//*[@role='status'][.//button]")
            label = t(f"tour.{step}")
            control = bubble.find_element(By.XPATH, f".//button[normalize-space()={xp(label)}]")
            drv.recorder.shot(f"tour-{step}")
            mobile.assert_tappable(drv, control, f"tour '{label}'", reveal=False)
            close = bubble.find_element(By.XPATH, f".//button[@aria-label={xp(t('tour.close'))}]")
            mobile.assert_tappable(drv, close, "tour close", reveal=False)
            ios.native_tap(drv, control)
            time.sleep(0.6)
        tour.wait_closed()

    def test_date_poll_sheet_rows_fit_and_line_up(self, member):
        """Reported on an iPhone: Safari drew the time fields wider and taller than their column, so
        they stuck out of the sheet on the right and their labels sat higher than the day labels."""
        drv, _, _ = member
        ios.open_page(drv, "/kvintet/messages", heading="#chat-message")
        chat = ChatPage(drv, timeout=20)
        chat.wait_loaded()
        ios.native_tap(drv, chat.find_visible(*ChatPage.FIND_DATE))
        sheet = _visible_dialog(drv)
        _settled(drv)
        drv.recorder.shot("poll-sheet")

        rows = drv.execute_script(
            """
            const box = (e) => { const r = e.getBoundingClientRect(); return {l: r.left, r: r.right, t: r.top, b: r.bottom}; };
            const sheet = arguments[0];
            return [...sheet.querySelectorAll("li")].filter((li) => li.querySelector("input[type=time]")).map((li) => {
              const time = li.querySelector("input[type=time]");
              const day = [...li.querySelectorAll("button")].find((b) => !b.contains(time) && b.getBoundingClientRect().width > 100);
              const labels = [...li.querySelectorAll("label")].map(box);
              return {sheet: box(sheet), vw: innerWidth, time: box(time), day: box(day), labels};
            });
            """,
            sheet,
        )
        assert rows, "the poll sheet should have at least one day-and-time row"
        for i, row in enumerate(rows, start=1):
            time_box, day, edge = row["time"], row["day"], min(row["sheet"]["r"], row["vw"])
            assert time_box["r"] <= edge + 0.5, f"row {i}: the time field ends at x={time_box['r']:.0f}, past the sheet's edge at {edge:.0f}"
            assert abs((time_box["b"] - time_box["t"]) - (day["b"] - day["t"])) <= 1, (
                f"row {i}: the time field is {time_box['b'] - time_box['t']:.0f}px tall, the day field "
                f"{day['b'] - day['t']:.0f}px"
            )
            assert abs(time_box["t"] - day["t"]) <= 1, f"row {i}: the time and day fields do not line up"
            tops = [label["t"] for label in row["labels"]]
            assert max(tops) - min(tops) <= 1, f"row {i}: the day and time labels are not on one line ({tops})"
        _sweep(drv, scope=sheet)
