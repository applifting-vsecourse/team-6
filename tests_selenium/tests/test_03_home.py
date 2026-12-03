"""Home (/overview): its heading in every state (#161), the members on a phone (#148) and the
best-match cards at the Figma sizes (#170).

What Home shows for a forming or an active kvintet is covered with those features
(test_05_proposal_voting_and_leaving, test_06_active_kvintet_and_chat).
"""

import time

import pytest
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait

from ..conftest import inject_session
from ..helpers.api_client import ApiClient
from ..helpers.i18n import t
from ..helpers.test_data import generate_random_user
from ..pages.base_page import BasePage
from ..pages.kvintet_page import KvintetPage
from ..pages.overview_page import OverviewPage

# The line #161 removed: "Neděle 23. listopadu" / "Sunday, November 23", in the page's language.
_HEADER_DATE_JS = """
const lang = document.documentElement.lang || "cs";
return new Intl.DateTimeFormat(lang, {weekday: "long", day: "numeric", month: "long"}).format(new Date());
"""


def _home_state(scenario, state):
    """A signed-in ApiClient whose Home shows `state`."""
    if state == "not-onboarded":
        user = generate_random_user("py-home")
        api = ApiClient()
        assert api.sign_up(user["email"], user["password"], user["name"], user["username"]).status_code == 200
        scenario.clients.append(api)
        return api
    if state == "no-kvintet":
        return scenario.user("py-home")[1]
    if state == "forming":
        return scenario.forming_kvintet(2, "py-home")[2][0][1]
    _, _, people = scenario.active_kvintet("py-home")
    api = people[0][1]
    api.session.post(api._url("/kvintets/mine/begins-seen"))
    return api


# Read in one go inside the page: Home re-renders as its data arrives, so an element held from
# an earlier call can go stale.
_ABOVE_HEADING_JS = """
const h1 = document.querySelector("main h1");
const above = [];
for (let e = h1.previousElementSibling; e; e = e.previousElementSibling) {
  if (e.innerText.trim()) above.push(e.innerText.trim());
}
return {main: document.querySelector("main").innerText, above};
"""


def _assert_no_date_above_heading(drv):
    BasePage(drv, timeout=15).find_visible(By.CSS_SELECTOR, "main h1")
    time.sleep(0.5)
    date = drv.execute_script(_HEADER_DATE_JS)
    page = drv.execute_script(_ABOVE_HEADING_JS)
    assert date.lower() not in page["main"].lower(), f"Home still shows the date '{date}'"
    assert not page["above"], f"something is above the Home heading: {page['above']}"


class TestHomeHeading:
    """#161: the heading is the first thing on Home; the date above it is gone."""

    @pytest.mark.parametrize("state", ["not-onboarded", "no-kvintet", "forming", "active"])
    def test_no_date_above_the_heading(self, driver, login_as, scenario, state):
        login_as(_home_state(scenario, state))
        BasePage(driver).open("/overview")
        _assert_no_date_above_heading(driver)

    def test_no_date_in_english_either(self, fresh_user, driver):
        page = BasePage(driver).open("/overview")
        page.find_visible(By.CSS_SELECTOR, "main h1")
        page.switch_language("English")
        WebDriverWait(driver, 5).until(lambda d: page.html_lang().startswith("en"))
        _assert_no_date_above_heading(driver)


@pytest.mark.mobile
class TestHomeOnPhone:
    @pytest.mark.parametrize("state", ["no-kvintet", "active"])
    def test_no_date_above_the_heading(self, phone, phone_login, scenario, state):
        phone_login(_home_state(scenario, state))
        BasePage(phone).open("/overview")
        _assert_no_date_above_heading(phone)

    def test_members_are_listed_on_a_phone(self, mobile_driver, scenario):
        """#148: on a phone, the kvintet page still shows who is in the kvintet."""
        _, _, people = scenario.active_kvintet("py-home-members")
        api = people[0][1]
        api.session.post(api._url("/kvintets/mine/begins-seen"))
        inject_session(mobile_driver, api)

        page = KvintetPage(mobile_driver).open()
        page.wait_for_heading(t("overview.active.heading"))
        page.wait_for_text(people[1][0]["name"])


# Figma H2 at 1440: a 1200 x 380 best match (picture 640 wide) over two 132 px cards with 200 px
# covers. Only the best match's faces are animated (SVG) before anything is hovered.
_CARDS_JS = """
const box = e => e.getBoundingClientRect();
const hero = document.querySelector("main section[aria-labelledby]");
const heroCover = hero.querySelector("[data-cover]");
const cards = [...document.querySelectorAll("main li")].filter(li => li.querySelector(":scope > [data-cover]"));
const faces = (root, tag) => root.querySelectorAll(`[data-seat='member'] ${tag}`).length;
return {
  hero: box(hero).width, heroHeight: box(hero).height, heroCover: box(heroCover).width,
  seats: heroCover.querySelectorAll("[data-seat='member']").length,
  animated: faces(heroCover, "svg"),
  cards: cards.map(li => ({width: box(li).width, height: box(li).height,
    cover: box(li.querySelector("[data-cover]")).width, animated: faces(li, "svg"), still: faces(li, "img")})),
};
"""


class TestHomeBestMatch:
    def test_cards_have_the_figma_sizes_and_only_the_best_match_watches_the_pointer(self, user_no_kvintet):
        drv = user_no_kvintet
        drv.execute_cdp_cmd(
            "Emulation.setDeviceMetricsOverride",
            {"width": 1440, "height": 900, "deviceScaleFactor": 1, "mobile": False},
        )
        page = BasePage(drv, timeout=15).open("/overview")
        page.wait_for_text(t("overview.alsoForYou.title"))
        page.find(By.CSS_SELECTOR, "main li [data-seat='member'] img")

        home = drv.execute_script(_CARDS_JS)

        assert abs(home["hero"] - 1200) <= 2, home
        assert 378 <= home["heroHeight"] <= 392, home  # even with the seeded very long title
        assert abs(home["heroCover"] - 640) <= 3, home
        assert home["seats"] and home["animated"] == home["seats"], home
        assert len(home["cards"]) == 2, home
        for card in home["cards"]:
            assert abs(card["width"] - 588) <= 2, home
            assert 130 <= card["height"] <= 150, home
            assert abs(card["cover"] - 200) <= 2, home
            assert card["animated"] == 0 and card["still"] > 0, home
