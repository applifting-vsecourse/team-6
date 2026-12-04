"""Phone layout: every control is on screen, not covered, and reachable above the keyboard.

Every test runs on each phone in conftest.PHONES (a small 320x568 one and a common 390x844 one),
with touch emulation and the fake on-screen keyboard from helpers/mobile.py. "Tappable" means:
after scrolling it into view the way a user would, the control is fully inside the visible area
(above the keyboard when it is open) and nothing else, such as the sticky header, the mascot,
or a sheet, sits on top of it.

Covers the phone work in #88 (app shell and menu), #106/#113 (bottom sheets, swipe to dismiss),
#115 (dialogs with the keyboard open), #125/#145/#147/#148 (phone fixes), #197 (bottom tab bar).
"""

import time

import pytest
from selenium.webdriver.common.by import By

from ..helpers import mobile
from ..helpers.api_client import ApiClient
from ..helpers.i18n import t, xp
from ..helpers.test_data import FRONTEND_URL, generate_random_proposal, in_days, generate_random_user
from ..pages.base_page import DIALOG, BasePage, button
from ..pages.chat_page import ChatPage
from ..pages.feed_page import FeedPage
from ..pages.kvintet_page import KvintetPage
from ..pages.login_page import LoginPage
from ..pages.onboarding_page import OnboardingPage
from ..pages.overview_page import OverviewPage
from ..pages.profile_page import ProfilePage
from ..pages.tour import Tour

pytestmark = pytest.mark.mobile

MENU_BUTTON = BasePage.MENU_BUTTON
TAB_BAR = BasePage.TAB_BAR


def _sweep(driver, scope=None, skip=()):
    mobile.assert_no_horizontal_scroll(driver)
    mobile.assert_all_controls_tappable(driver, scope, skip)


def _tab(href):
    return (By.CSS_SELECTOR, f"nav[data-tab-bar] a[href='{href}']")


def _current_tab(page):
    return page.find_visible(By.CSS_SELECTOR, "nav[data-tab-bar] [aria-current]").get_dom_attribute("href")


def _tab_names(bar):
    return [tab.text.split("\n")[-1] for tab in bar.find_elements(By.CSS_SELECTOR, "a, button")]


def _page_overflow(driver):
    return driver.execute_script("return document.documentElement.scrollHeight - window.innerHeight")


def _visible_dialog(driver):
    return BasePage(driver).find_visible(By.XPATH, DIALOG)


def _typing_in(driver, element):
    """Focuses a text field (opening the keyboard) and checks the field itself is not hidden."""
    mobile.focus(driver, element)
    assert mobile.keyboard_height(driver) > 0, "focusing a text field should open the keyboard"
    mobile.assert_tappable(driver, element, "the focused field", reveal=False)


@pytest.fixture
def signed_in_phone(phone, phone_login, scenario):
    """A phone signed in as a fresh onboarded user with no kvintet. Returns (phone, user, api)."""
    user, api = scenario.user("py-phone")
    phone_login(api)
    return phone, user, api


# --- public pages -----------------------------------------------------------------------


class TestPublicScreens:
    @pytest.mark.parametrize("path", ["/", "/login", "/signup", "/how-it-works", "/code-of-conduct"])
    def test_page_fits_and_every_control_is_tappable(self, phone, path):
        page = BasePage(phone).open(path)
        page.find_visible(By.CSS_SELECTOR, "main h1")
        time.sleep(1)  # let entrance animations finish
        # The landing video starts muted as soon as it scrolls into view and drops its play
        # overlay, so the play button is never there to be tapped once it is on screen.
        _sweep(phone, skip=(t("videoPlayer.play"),))

    def test_sign_in_cover_is_left_out_on_a_phone(self, phone):
        """#191: the picture beside the form is a desktop thing; a phone gets the form alone."""
        page = LoginPage(phone).open()
        page.find_visible(*LoginPage.SUBMIT)

        assert not page.find_all_visible(*LoginPage.COVER)

    def test_corner_background_stays_inside_the_page_and_small_shapes_are_hidden(self, phone):
        BasePage(phone).open("/login").find(By.CSS_SELECTOR, "main [data-testid='corner-background']")
        visible = phone.execute_script(
            "return [...document.querySelectorAll(\"[data-testid='corner-background'] svg\")]"
            ".filter(s => s.getBoundingClientRect().width > 0).length"
        )
        assert visible == 2  # the two big corner blobs; the small ones need a 1440px screen
        mobile.assert_no_horizontal_scroll(phone)

    def test_sign_in_while_the_keyboard_is_open(self, phone, scenario):
        user, _ = scenario.user("py-phone-login")
        page = BasePage(phone).open("/login")
        submit = page.find_visible(By.CSS_SELECTOR, "main button[type='submit']")

        for name, value in (("email", user["email"]), ("password", user["password"])):
            field = page.find_visible(By.NAME, name)
            _typing_in(phone, field)
            field.send_keys(value)
            mobile.assert_tappable(phone, submit, "Sign in, with the keyboard open")

        submit.click()
        page.wait_for_url(r"/overview")

    def test_sign_up_form_with_the_keyboard_open(self, phone):
        page = BasePage(phone).open("/signup")
        submit = page.find_visible(By.CSS_SELECTOR, "main button[type='submit']")
        consent = page.find(By.CSS_SELECTOR, "main button[role='checkbox']")

        for name in ("name", "username", "email", "password", "passwordConfirmation"):
            _typing_in(phone, page.field(name))
            mobile.assert_tappable(phone, consent, "community-rules checkbox, with the keyboard open")
            mobile.assert_tappable(phone, submit, "Create account, with the keyboard open")

    def test_validation_messages_do_not_push_the_submit_button_away(self, phone):
        page = BasePage(phone).open("/signup")
        page.click(By.CSS_SELECTOR, "main button[type='submit']")
        page.wait_for_text(t("auth.validation.nameRequired"))
        _sweep(phone)

    def test_phone_menu_opens_and_its_links_navigate(self, phone):
        page = BasePage(phone).open("/")
        page.click(*MENU_BUTTON)
        sheet = _visible_dialog(phone)
        _sweep(phone, scope=sheet)

        page.click(By.XPATH, f"{DIALOG}//a[@href='/login']")
        page.wait_for_url(r"/login")
        page.wait_until_gone(By.XPATH, DIALOG)


# --- signed in ------------------------------------------------------------------------------


class TestSignedInScreens:
    @pytest.mark.parametrize("path", ["/overview", "/kvintet/feed", "/profile"])
    def test_page_fits_and_every_control_is_tappable(self, signed_in_phone, path):
        phone, _, _ = signed_in_phone
        page = BasePage(phone).open(path)
        page.find_visible(By.CSS_SELECTOR, "main h1")
        time.sleep(1)
        _sweep(phone)

    def test_the_tab_bar_replaces_the_menu_and_the_footer(self, signed_in_phone):
        """#197: three tabs without a kvintet, stuck to the bottom, the current one marked."""
        phone, _, _ = signed_in_phone
        page = OverviewPage(phone).open()
        bar = page.find_visible(*TAB_BAR)

        assert _tab_names(bar) == [t("nav.overview"), t("nav.feedTab"), t("nav.profile")]
        assert not phone.find_elements(*MENU_BUTTON)
        assert not phone.find_element(By.CSS_SELECTOR, "[data-site-footer]").is_displayed()
        assert abs(mobile.rect(phone, bar)["bottom"] - phone.execute_script("return window.innerHeight")) <= 1
        _sweep(phone, scope=bar)
        assert _current_tab(page) == "/overview"

        page.click(*_tab("/kvintet/feed"))
        page.wait_for_url(r"/kvintet/feed")
        assert _current_tab(page) == "/kvintet/feed"

    def test_the_profile_holds_what_the_menu_held(self, signed_in_phone):
        """#197: the header avatar leads to the profile, with settings, links and sign-out."""
        phone, _, _ = signed_in_phone
        page = OverviewPage(phone).open()
        page.click(*BasePage.HEADER_AVATAR)
        profile = ProfilePage(phone).wait_loaded()

        for href in ("/how-it-works", "/code-of-conduct", "/privacy"):
            mobile.assert_tappable(phone, profile.find(By.CSS_SELECTOR, f"main a[href='{href}']"), href)
        profile.find(*button(t("tour.replay"), scope="//main"))
        _sweep(phone)

        profile.click(*button(t("auth.signOut"), scope="//main"))
        profile.wait_for_url(r"/login")
        phone.get(f"{FRONTEND_URL}/overview")
        profile.wait_for_url(r"/login")

    def test_a_member_has_the_kvintet_tab_with_the_unread_count(self, phone, phone_login, scenario):
        """#197: a fourth tab with the chat badge; the feed stays, faded, and says why."""
        _, _, people = scenario.active_kvintet("py-phone-tabs")
        me, other = people[0][1], people[1][1]
        me.session.post(me._url("/kvintets/mine/begins-seen"))
        other.send_message("Ahoj").raise_for_status()
        phone_login(me)
        page = OverviewPage(phone).open()

        page.wait_for_text(t("layout.unreadMessages", count=1))
        bar = page.find_visible(*TAB_BAR)
        assert _tab_names(bar)[1:] == [t("nav.kvintet"), t("nav.feedTab"), t("nav.profile")]
        _sweep(phone, scope=bar)

        page.click(By.CSS_SELECTOR, "nav[data-tab-bar] button[aria-disabled='true']")
        page.wait_for_text(t("nav.kvintetFeedDisabled"))
        assert page.path_and_query == "/overview"

        page.click(*_tab("/kvintet"))
        page.wait_for_url(r"/kvintet$")
        assert _current_tab(page) == "/kvintet"

    def test_join_from_the_feed_through_the_details_sheet(self, phone, phone_login, scenario):
        """On a phone the feed shows compact cards: View opens a details sheet with Join."""
        _, proposal, _ = scenario.forming_kvintet(1, prefix="py-phone-feed")
        _, api = scenario.user("py-phone-joiner")
        phone_login(api)
        feed = FeedPage(phone).open().wait_loaded()

        chip = feed.find(By.XPATH, f"//main//button[@data-slot='toggle-group-item'][normalize-space()={xp(proposal['category_label'])}]")
        mobile.assert_tappable(phone, chip, "category chip")
        chip.click()
        feed.wait_for_url(r"category=")

        view = feed.card(proposal["title"]).find_element(*button(t("kvintet.details.open"), scope="."))
        mobile.assert_tappable(phone, view, "Details")
        view.click()

        sheet = _visible_dialog(phone)
        feed.find_visible(By.XPATH, f"{DIALOG}//h2[normalize-space()={xp(proposal['title'])}]")  # sheet finished opening
        _sweep(phone, scope=sheet)
        join = sheet.find_element(*button(t("kvintet.details.join"), scope="."))
        join.click()
        OverviewPage(phone).wait_for_hero(proposal["title"], "overview.hero.eyebrowForming")
        assert api.get_my_kvintet().json()["title"] == proposal["title"]


# --- onboarding -------------------------------------------------------------------------------


class TestOnboardingOnPhone:
    @pytest.fixture
    def wizard(self, phone, phone_login, scenario):
        user = generate_random_user("py-phone-onb")
        api = ApiClient()
        assert api.sign_up(user["email"], user["password"], user["name"], user["username"]).status_code == 200
        scenario.clients.append(api)
        phone_login(api)
        page = OnboardingPage(phone).open()
        page.wait_for_page("role")
        return page

    def test_every_wizard_page_fits_and_nothing_covers_its_buttons(self, phone, wizard):
        """The guide mascot sits over every wizard page; it must not cover Continue or Back."""
        page = wizard

        def check():
            time.sleep(0.8)
            # Leaflet's own zoom buttons and attribution are part of the map widget.
            _sweep(phone, skip=("Zoom in", "Zoom out", "Leaflet", "OpenStreetMap"))

        check()
        page.pick_role()
        check()
        for step in ("teach", "learn", "interests", "summary", "days"):
            page.continue_to(step)
            check()
        page.check_option(t("onboarding.days.weekdays"))
        page.continue_to("time")
        check()
        page.check_option(t("onboarding.time.evenings"))
        page.continue_to("place")
        check()
        page.pick_place_on_map()
        page.continue_to("expectations")
        check()
        page.continue_to("frequency")
        check()
        page.check_option(t("onboarding.frequency.weekly"))
        page.continue_to("note")
        check()

        note = page.find_visible(*OnboardingPage.NOTE)
        _typing_in(phone, note)
        note.send_keys("Psáno na telefonu")
        mobile.assert_tappable(phone, page.find(*OnboardingPage.SUBMIT), "Done, with the keyboard open")
        page.find(*OnboardingPage.SUBMIT).click()
        page.wait_for_url(r"/overview")

    def test_search_fields_keep_continue_reachable(self, phone, wizard):
        page = wizard
        search = page.find_visible(By.CSS_SELECTOR, "main input[aria-label]")
        _typing_in(phone, search)
        search.send_keys(t("roles.software-engineer")[:6])
        time.sleep(0.5)
        mobile.assert_tappable(phone, page.find(*OnboardingPage.SUBMIT), "Continue, while searching roles")

    def test_map_can_be_tapped_on_a_phone(self, phone, wizard):
        page = wizard
        page.pick_role()
        for step in ("teach", "learn", "interests", "summary", "days"):
            page.continue_to(step)
        page.check_option(t("onboarding.days.weekdays"))
        page.continue_to("time")
        page.check_option(t("onboarding.time.evenings"))
        page.continue_to("place")

        mobile.assert_tappable(phone, page.find_visible(*OnboardingPage.MAP), "map")
        page.pick_place_on_map()
        page.continue_to("expectations")


    def test_preview_pill_never_covers_the_buttons(self, phone, wizard):
        """#192: Back / Continue and the pill under them stay on screen, however long the page."""
        page = wizard

        def check():
            time.sleep(0.8)
            pill = page.find_visible(*OnboardingPage.PILL)
            submit = page.find(*OnboardingPage.SUBMIT)
            mobile.assert_tappable(phone, submit, "Continue", reveal=False)
            see = page.find_visible(By.CSS_SELECTOR, f"{OnboardingPage.PILL[1]} button")
            mobile.assert_tappable(phone, see, "See them", reveal=False)
            assert mobile.rect(phone, submit)["bottom"] <= mobile.rect(phone, pill)["top"]

        check()
        page.pick_role()
        page.continue_to("teach")
        page.continue_to("learn")
        page.continue_to("interests")
        # Many chosen chips make the page far longer than the screen.
        for tag in ("coffee", "hiking", "board-games", "photography", "cycling", "music", "cooking", "travel"):
            search = page.find_visible(By.CSS_SELECTOR, "main input[aria-label]")
            search.send_keys(t(f"tags.{tag}"))
            page.click(By.CSS_SELECTOR, f"main button[aria-label={xp(t('onboarding.tags.addTag', name=t(f'tags.{tag}')))}]")
        mobile.blur(phone)
        for position in ("0", "document.body.scrollHeight / 4"):
            phone.execute_script(f"window.scrollTo(0, {position})")
            check()
        mobile.assert_no_horizontal_scroll(phone)

    def test_preview_bar_has_a_backdrop_only_over_answers(self, phone, wizard):
        """No box around Back / Continue and the pill unless answers really scroll under them."""
        page = wizard
        state = """
            const bar = arguments[0].parentElement.parentElement
            return {
              backdrop: getComputedStyle(bar, '::before').content !== 'none',
              under: bar.previousElementSibling.getBoundingClientRect().bottom > bar.getBoundingClientRect().top,
            }
        """

        def look(scroll):
            pill = page.find_visible(*OnboardingPage.PILL)
            phone.execute_script(f"window.scrollTo(0, {scroll})")
            time.sleep(0.8)
            return phone.execute_script(state, pill)

        page.open("/onboarding?page=interests")  # a long page
        assert look("0") == {"backdrop": True, "under": True}
        assert look("document.body.scrollHeight") == {"backdrop": False, "under": False}

        page.open("/onboarding?page=days")  # two answers: they fit on all but the shortest phone
        if phone.execute_script("return window.innerHeight") > 700:
            assert look("0") == {"backdrop": False, "under": False}

    def test_preview_gets_out_of_the_way_of_the_keyboard(self, phone, wizard):
        page = wizard
        stuck = "return getComputedStyle(arguments[0].parentElement.parentElement).position"
        pill = page.find_visible(*OnboardingPage.PILL)
        assert phone.execute_script(stuck, pill) == "sticky"

        search = page.find_visible(By.CSS_SELECTOR, "main input[aria-label]")
        _typing_in(phone, search)
        assert phone.execute_script(stuck, pill) != "sticky"
        mobile.assert_tappable(phone, page.find(*OnboardingPage.SUBMIT), "Continue, with the keyboard open")

        mobile.blur(phone)
        assert phone.execute_script(stuck, pill) == "sticky"

    def test_see_them_opens_a_sheet_and_returns_to_the_same_step(self, phone, wizard):
        page = wizard
        page.see_them()
        sheet = _visible_dialog(phone)
        time.sleep(0.6)  # the sheet slides in
        assert 1 <= len(sheet.find_elements(By.TAG_NAME, "li")) <= 5
        _sweep(phone, scope=sheet)

        page.click(By.XPATH, f"{DIALOG}//button[normalize-space()={xp(t('common.close'))}]")
        page.wait_until_gone(By.XPATH, DIALOG)
        assert page.current_page == "role"


# --- bottom sheets ----------------------------------------------------------------------------


class TestBottomSheets:
    def test_start_kvintet_sheet_stays_above_the_keyboard(self, signed_in_phone):
        """#106 / #115: the sheet docks to the bottom and rides above the keyboard while typing."""
        phone, _, api = signed_in_phone
        dialog = FeedPage(phone).open().wait_loaded().open_start_dialog()
        sheet = _visible_dialog(phone)
        time.sleep(0.5)

        screen_height = phone.execute_script("return window.innerHeight")
        assert abs(mobile.rect(phone, sheet)["bottom"] - screen_height) <= 1, "sheet should dock to the bottom"
        _sweep(phone, scope=sheet)

        proposal = generate_random_proposal("py-phone-sheet")
        for name, value in (("title", proposal["title"]), ("description", proposal["description"])):
            field = dialog.field(name, scope=DIALOG)
            _typing_in(phone, field)
            field.send_keys(value)

            visible = mobile.visible_area(phone)
            box = mobile.rect(phone, sheet)
            assert box["bottom"] <= visible["bottom"] + 1, f"sheet goes under the keyboard while typing the {name}"
            assert box["top"] >= visible["top"] - 1, f"sheet top is cut off while typing the {name}"
            mobile.assert_tappable(phone, phone.find_element(*dialog.SUBMIT), "Start kvintet, with the keyboard open")
            mobile.assert_tappable(
                phone, phone.find_element(*button(t("kvintet.dialog.cancel"), scope=DIALOG)), "Cancel, with the keyboard open"
            )
            title = phone.find_element(By.XPATH, f"{DIALOG}//h2")
            mobile.assert_tappable(phone, title, "the sheet's title, with the keyboard open")

        dialog.toggle_category(proposal["category_label"])  # tapped while the keyboard is still up
        phone.find_element(*dialog.SUBMIT).click()
        OverviewPage(phone).wait_for_hero(proposal["title"], "overview.hero.eyebrowForming")
        assert api.get_my_kvintet().json()["title"] == proposal["title"]

    def test_swipe_down_dismisses_a_sheet_and_a_short_swipe_does_not(self, phone, phone_login, scenario):
        """#113: drag a phone sheet down to dismiss it; a small drag snaps back."""
        _, _, people = scenario.forming_kvintet(2)
        phone_login(people[0][1])
        overview = KvintetPage(phone).open()
        overview.wait_loaded()
        overview.open_leave_dialog()

        mobile.swipe_down(phone, _visible_dialog(phone), 60)
        time.sleep(0.6)
        assert overview.is_visible(By.XPATH, DIALOG, timeout=1), "a 60px drag should snap back, not dismiss"

        mobile.swipe_down(phone, _visible_dialog(phone), 220)
        overview.wait_until_gone(By.XPATH, DIALOG)
        assert people[0][1].get_my_kvintet().status_code == 200, "dismissing must not leave the kvintet"

    @pytest.mark.parametrize("from_top", [10, 45, 200], ids=["handle", "title", "middle"])
    def test_swipe_down_dismisses_the_create_sheet(self, phone, phone_login, scenario, from_top):
        _, api = scenario.user("py-phone-create-swipe")
        phone_login(api)
        home = OverviewPage(phone).open()
        home.click(*button(t("overview.noKvintet.startOwn"), scope="//main"))
        home.find_visible(By.XPATH, DIALOG)
        time.sleep(0.6)

        mobile.swipe_down(phone, _visible_dialog(phone), 220, from_top=from_top)

        home.wait_until_gone(By.XPATH, DIALOG)

    def test_a_tall_details_sheet_leaves_the_page_showing_and_keeps_join_in_reach(self, phone, phone_login, scenario):
        """The sheet stops short of the top, only its body scrolls, and the handle always pulls it down."""
        scenario.forming_kvintet(4, "py-phone-tall")
        _, api = scenario.user("py-phone-tall-me")
        phone_login(api)
        home = OverviewPage(phone).open()
        title = home.find_visible(By.CSS_SELECTOR, "main article h2").text
        home.open_details(title)
        time.sleep(0.6)
        sheet = _visible_dialog(phone)

        gap = phone.execute_script("return arguments[0].getBoundingClientRect().top / window.innerHeight", sheet)
        assert gap >= 0.1, f"the sheet covers the page up to {gap:.0%} from the top"
        scrolled = phone.execute_script(
            "const body = [...arguments[0].children].find(e => getComputedStyle(e).overflowY === 'auto');"
            "body.scrollTop = 120; return body.scrollTop",
            sheet,
        )
        assert scrolled > 0, "the details of a four-member kvintet should scroll"
        join = sheet.find_element(*button(t("kvintet.details.join"), scope="."))
        mobile.assert_tappable(phone, join, "Join, with the details scrolled")

        mobile.swipe_down(phone, sheet, 220)
        home.wait_until_gone(By.XPATH, DIALOG)

    def test_swipe_down_dismisses_the_phone_menu(self, phone):
        page = BasePage(phone).open("/")
        page.click(*MENU_BUTTON)
        page.find_visible(By.XPATH, DIALOG)
        time.sleep(0.8)

        mobile.swipe_down(phone, _visible_dialog(phone), 220, from_top=24)

        page.wait_until_gone(By.XPATH, DIALOG)

    def test_leave_sheet_buttons_are_tappable(self, phone, phone_login, scenario):
        _, _, people = scenario.forming_kvintet(2)
        phone_login(people[0][1])
        overview = KvintetPage(phone).open()
        overview.open_leave_dialog()
        _sweep(phone, scope=_visible_dialog(phone))
        overview.confirm_leave()
        assert people[0][1].get_my_kvintet().status_code != 200

    def test_delete_account_sheet_buttons_are_tappable(self, signed_in_phone):
        phone, _, _ = signed_in_phone
        profile = ProfilePage(phone).open().wait_loaded()
        profile.open_delete_dialog()
        _sweep(phone, scope=_visible_dialog(phone))
        profile.cancel_delete()


# --- kvintet screens --------------------------------------------------------------------------


class TestKvintetScreensOnPhone:
    def test_forming_kvintet_screen(self, phone, phone_login, scenario):
        _, _, people = scenario.forming_kvintet(3)
        phone_login(people[0][1])
        overview = KvintetPage(phone).open()
        overview.wait_for_text(t("overview.forming.canVoteTitle"))
        _sweep(phone)

        # #171: the cover of the kvintet fits the screen width.
        cover = phone.find_element(By.CSS_SELECTOR, "main [data-cover]")
        assert cover.rect["x"] >= 0 and cover.rect["x"] + cover.rect["width"] <= phone.execute_script("return window.innerWidth")

        vote = phone.find_element(*button(t("overview.forming.voteButton"), scope="//main"))
        mobile.assert_tappable(phone, vote, "Start now")
        vote.click()
        overview.wait_for_text(t("kvintet.vote.voted"))

        # #146: who is in the kvintet is one tap away.
        overview.open_members_tab(3)
        overview.wait_for_text(t("overview.forming.whoTitle"))
        _sweep(phone)

    def test_a_long_kvintet_title_fits_the_phone(self, phone, phone_login, scenario):
        """#174: the title is cut to three lines and a tap shows the rest."""
        title = ("Supercalifragilisticexpialidocious" * 4)[:120]
        _, api = scenario.user("py-phone-long")
        api.create_kvintet(title, "A description long enough.", ["data-ai"])
        phone_login(api)
        page = KvintetPage(phone).open().wait_loaded()
        mobile.assert_no_horizontal_scroll(phone)

        toggle = page.find_visible(By.CSS_SELECTOR, "main h1 button[aria-expanded='false']")
        lines = "const e = arguments[0]; return e.clientHeight / parseFloat(getComputedStyle(e).lineHeight);"
        assert phone.execute_script(lines, toggle.find_element(By.XPATH, "./span")) <= 3.1
        toggle.click()
        page.find_visible(By.CSS_SELECTOR, "main h1 button[aria-expanded='true']")
        mobile.assert_no_horizontal_scroll(phone)

    def test_a_member_with_many_topics_fits_the_phone(self, phone, phone_login, scenario):
        """#174: a row of topics shows three and "+N", which opens that row only."""
        _, api = scenario.user("py-phone-tags")
        tag_ids = [str(tag["id"]) for tag in api.reference()["tags"]]
        api.complete_onboarding(teachTagIds=tag_ids[:50], interestTagIds=tag_ids[50:55])
        api.create_kvintet(f"py-phone-tags {int(time.time())}", "A description long enough.", ["data-ai"])
        phone_login(api)
        page = KvintetPage(phone).open().wait_loaded()
        page.open_members_tab(1)
        _sweep(phone)

        label = t("kvintet.members.showAllTags", count=47, heading=t("kvintet.members.teaches"))
        page.click(By.XPATH, f"//main//button[@aria-label={xp(label)}]")

        less = page.find_visible(*button(t("kvintet.description.showLess"), scope="//main"))
        row = less.find_element(By.XPATH, "./ancestor::ul[1]")
        assert len(row.find_elements(By.CSS_SELECTOR, "li[title]")) == 50
        other = t("kvintet.members.showAllTags", count=2, heading=t("kvintet.members.interests"))
        assert page.is_visible(By.XPATH, f"//main//button[@aria-label={xp(other)}]"), "the other row stays closed"
        _sweep(phone)

    def test_forming_home_teaser(self, phone, phone_login, scenario):
        _, proposal, people = scenario.forming_kvintet(3, "py-phone-home-forming")
        phone_login(people[0][1])
        home = OverviewPage(phone).open()
        home.wait_for_hero(proposal["title"], "overview.hero.eyebrowForming")
        _sweep(phone)

        cover = phone.find_element(By.CSS_SELECTOR, "main [data-cover]")
        assert cover.rect["x"] >= 0 and cover.rect["x"] + cover.rect["width"] <= phone.execute_script("return window.innerWidth")

    def test_home_swipe_deck(self, phone, phone_login, scenario):
        """#170: without a kvintet Home is a deck: swipe or tap for the next one, details open a sheet."""
        _, first, _ = scenario.forming_kvintet(1, "py-phone-deck-a")
        scenario.forming_kvintet(1, "py-phone-deck-b")
        _, api = scenario.user("py-phone-deck-me")
        phone_login(api)
        home = OverviewPage(phone).open()
        total = len(api.session.get(api._url("/kvintets/feed")).json()["items"])

        counter = By.XPATH, f"//main//p[@aria-live='polite']"
        home.find_visible(*counter)
        assert t("overview.deck.counter", current=1, total=total) == home.find_visible(*counter).text
        _sweep(phone)

        cover = phone.find_element(By.CSS_SELECTOR, "main article [data-cover]")
        assert cover.rect["x"] >= 0 and cover.rect["x"] + cover.rect["width"] <= phone.execute_script("return window.innerWidth")

        card = phone.find_element(By.CSS_SELECTOR, "main article")
        assert card.find_elements(*button(t("kvintet.details.open"), scope=".")), "Details belongs inside the card"

        # Held halfway, the card uncovers the next kvintet; let go early and it springs back.
        held = mobile.hold_swipe(phone, card, -60)
        under = phone.find_element(By.CSS_SELECTOR, "main [data-under-card] h2").text
        held()

        mobile.swipe_left(phone, phone.find_element(By.CSS_SELECTOR, "main article"), 200)
        home.wait_for_text(t("overview.deck.counter", current=2, total=total))
        assert phone.find_element(By.CSS_SELECTOR, "main article h2").text == under

        title = phone.find_element(By.CSS_SELECTOR, "main article h2").text
        home.open_details(title)
        sheet = _visible_dialog(phone)
        _sweep(phone, scope=sheet)
        sheet.find_element(*button(t("kvintet.details.join"), scope=".")).click()
        home.wait_for_hero(title, "overview.hero.eyebrowForming")
        assert api.get_my_kvintet().json()["title"] == title

    def test_kvintet_begins_and_active_screens(self, phone, phone_login, scenario):
        _, proposal, people = scenario.active_kvintet("py-phone-active")
        phone_login(people[0][1])

        OverviewPage(phone).open().wait_for_url(r"/kvintet/begins")
        time.sleep(1)
        _sweep(phone)

        api = people[0][1]
        api.session.post(api._url("/kvintets/mine/begins-seen"))
        overview = KvintetPage(phone).open()
        overview.wait_for_title(proposal["title"])
        _sweep(phone)
        overview.open_members_tab(5)
        _sweep(phone)

        # Home is the teaser of the same kvintet.
        home = OverviewPage(phone).open()
        home.wait_for_hero(proposal["title"], "overview.hero.eyebrowActive")
        _sweep(phone)

    def test_chat_composer_and_send_stay_above_the_keyboard(self, phone, phone_login, scenario):
        _, _, people = scenario.active_kvintet("py-phone-chat")
        phone_login(people[0][1])
        chat = ChatPage(phone).open().wait_loaded()
        _sweep(phone)

        # #197: the chat fills the room between header and tab bar, so only the messages scroll.
        composer = chat.find_visible(*ChatPage.INPUT)
        bar = chat.find_visible(*TAB_BAR)
        assert _page_overflow(phone) <= 1, "the chat page should not scroll"
        assert mobile.rect(phone, composer)["bottom"] <= mobile.rect(phone, bar)["top"]
        assert _current_tab(chat) == "/kvintet"

        _typing_in(phone, composer)
        assert not bar.is_displayed(), "the tab bar should get out of the keyboard's way"
        text = f"Z telefonu {int(time.time())}"
        composer.send_keys(text)
        send = chat.find(*ChatPage.SEND)
        mobile.assert_tappable(phone, send, "Send, with the keyboard open")
        send.click()

        sent = chat.wait_for_message(text)
        mobile.assert_tappable(phone, sent, "the message just sent")

        mobile.blur(phone)
        assert bar.is_displayed(), "the tab bar should come back with the keyboard gone"

    def test_date_poll_chip_sheet_and_poll_are_tappable(self, phone, phone_login, scenario):
        _, _, people = scenario.active_kvintet("py-phone-poll")
        resp = people[1][1].create_poll([in_days(3), in_days(4)])
        assert resp.status_code == 201, resp.text
        phone_login(people[0][1])
        chat = ChatPage(phone).open().wait_loaded()
        chat.wait_for_text(t("chat.poll.title"))
        _sweep(phone)

        chip = chat.find_visible(*ChatPage.FIND_DATE)
        mobile.assert_tappable(phone, chip, "Find a date chip")
        for box in chat.poll_boxes():
            mobile.assert_tappable(phone, box, "poll option")

        chip.click()
        chat.find_visible(By.XPATH, f"//*[@role='dialog']//button[normalize-space()={xp(t('chat.poll.sheet.submit'))}]")
        time.sleep(1)
        _sweep(phone)

    def test_tour_bubble_buttons_are_on_screen(self, phone, phone_login, scenario):
        from ..helpers.api_client import create_onboarded_user

        _, api = create_onboarded_user("py-phone-tour", tour_done=False)
        scenario.clients.append(api)
        phone_login(api)
        OverviewPage(phone).open()

        tour = Tour(phone)
        tour.bubble_text()
        for step in ("next", "next", "done"):
            bubble = phone.find_element(By.XPATH, "//*[@role='status'][.//button]")
            label = t(f"tour.{step}")
            control = bubble.find_element(By.XPATH, f".//button[normalize-space()={xp(label)}]")
            mobile.assert_tappable(phone, control, f"tour '{label}'", reveal=False)
            mobile.assert_tappable(phone, bubble.find_element(By.XPATH, f".//button[@aria-label={xp(t('tour.close'))}]"), "tour close", reveal=False)
            control.click()
            time.sleep(1)
        tour.wait_closed()


# --- the checks themselves --------------------------------------------------------------------


class TestTheLayoutChecksCatchProblems:
    """A green run only means something if the checks can fail. These break the page on purpose."""

    def test_a_covered_button_is_reported(self, phone):
        page = BasePage(phone).open("/login")
        submit = page.find_visible(By.CSS_SELECTOR, "main button[type='submit']")
        phone.execute_script(
            "const r = arguments[0].getBoundingClientRect();"
            "const cover = document.createElement('div');"
            "cover.id = 'test-cover';"
            "Object.assign(cover.style, {position: 'absolute', zIndex: 9999, background: 'red',"
            " left: r.left + 'px', top: (r.top + window.scrollY) + 'px', width: r.width + 'px', height: r.height + 'px'});"
            "document.body.appendChild(cover);",
            submit,
        )
        problems = mobile.tap_problems(phone, submit, reveal=False)
        assert any("covered by <div#test-cover" in p for p in problems), problems

    def test_a_wrapped_link_passes_until_one_of_its_lines_is_covered(self, phone):
        BasePage(phone).open("/login")
        phone.execute_script(
            "const p = document.createElement('p');"
            "p.style.cssText = 'position:fixed;top:120px;left:16px;width:200px;margin:0;z-index:9000;"
            "font:16px/24px monospace;background:white';"
            "p.innerHTML = 'Some text before <a id=\"test-wrap\" href=\"#x\">a link long enough to wrap</a>';"
            "document.body.appendChild(p);"
        )
        anchor = phone.find_element(By.ID, "test-wrap")
        assert phone.execute_script("return arguments[0].getClientRects().length", anchor) > 1
        assert mobile.tap_problems(phone, anchor, reveal=False) == []

        phone.execute_script(
            "const lines = arguments[0].getClientRects(); const r = lines[lines.length - 1];"
            "const cover = document.createElement('div');"
            "cover.id = 'test-cover';"
            "Object.assign(cover.style, {position: 'fixed', zIndex: 9999, background: 'red',"
            " left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px'});"
            "document.body.appendChild(cover);",
            anchor,
        )
        problems = mobile.tap_problems(phone, anchor, reveal=False)
        assert any("covered by <div#test-cover" in p for p in problems), problems

    def test_a_button_under_the_keyboard_is_reported(self, phone):
        page = BasePage(phone).open("/login")
        phone.execute_script(
            "const bar = document.createElement('div');"
            "Object.assign(bar.style, {position: 'fixed', left: 0, right: 0, bottom: 0, height: '60px', zIndex: 50});"
            "bar.innerHTML = '<button id=\"test-low\" style=\"width:100%;height:60px\">low</button>';"
            "document.body.appendChild(bar);"
        )
        _typing_in(phone, page.find_visible(By.NAME, "email"))
        problems = mobile.tap_problems(phone, phone.find_element(By.ID, "test-low"), reveal=False)
        assert any("not fully on screen" in p for p in problems), problems

    def test_horizontal_overflow_is_reported(self, phone):
        BasePage(phone).open("/login")
        phone.execute_script(
            "const wide = document.createElement('div'); wide.style.width = '2000px'; wide.style.height = '1px';"
            "document.body.appendChild(wide);"
        )
        with pytest.raises(AssertionError, match="wider than"):
            mobile.assert_no_horizontal_scroll(phone)
