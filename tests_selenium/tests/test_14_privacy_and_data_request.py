"""Asking for a copy of your data by e-mail, and the privacy notice (#178).

There is deliberately no export endpoint and no download: the profile page and the notice send
people to the support address, and the admin answers by hand. Everything in a browser runs on the
desktop layout and on every phone in conftest.PHONES. The e-mail itself and the admin's manual
answer happen outside the app, so no test covers them.
"""

import pytest
import requests
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

from ..helpers import mobile
from ..helpers.api_client import ApiClient
from ..helpers.i18n import t, xp
from ..helpers.test_data import BACKEND_URL, FRONTEND_URL, generate_random_user, support_email
from ..pages.base_page import DIALOG, BasePage, link
from ..pages.privacy_page import SECTIONS, PrivacyPage
from ..pages.profile_page import ProfilePage
from ..pages.signup_page import SignUpPage

LANGUAGES = {"cs": "Čeština", "en": "English"}

# Words that would label a self-service download control, in either language.
DOWNLOAD_WORDS = ("download", "export", "stáhn", "stahov")


def _switch_language(page, lang):
    """Picks a language the way a user of this layout does, then reloads to prove it sticks."""
    if page.driver.layout == "desktop":
        page.switch_language(LANGUAGES[lang])
    elif page.driver.find_elements(*BasePage.TAB_BAR):  # onboarded: the settings are on the profile
        page.click(By.XPATH, f"//main//button[@aria-label={xp(LANGUAGES[lang])}]")
    else:
        page.click(*BasePage.MENU_BUTTON)
        page.click(By.XPATH, f"{DIALOG}//button[@aria-label={xp(LANGUAGES[lang])}]")
    WebDriverWait(page.driver, page.timeout).until(lambda _: page.html_lang() == lang)
    page.driver.refresh()


def _download_controls(driver):
    """Buttons and links in the page content that look like a way to download data."""
    found = driver.find_elements(By.CSS_SELECTOR, "main a[download]")
    for control in driver.find_elements(By.CSS_SELECTOR, "main button, main a[href]"):
        label = f"{control.text} {control.get_attribute('aria-label') or ''}".lower()
        if any(word in label for word in DOWNLOAD_WORDS):
            found.append(control)
    return [c.get_attribute("outerHTML")[:200] for c in found]


def _squash(element):
    return " ".join(element.text.split())


@pytest.fixture
def profile(layout, layout_login, scenario):
    """The profile page of a fresh onboarded user, in this layout."""
    _, api = scenario.user("py-data")
    layout_login(api)
    page = ProfilePage(layout).open().wait_loaded()
    page.data_section()
    return page


# --- "Your data" on the profile page ----------------------------------------------------


class TestYourDataOnProfile:
    @pytest.mark.parametrize("lang", list(LANGUAGES))
    def test_says_where_to_write_and_what_to_expect(self, profile, lang):
        _switch_language(profile, lang)
        text = _squash(profile.data_section(lang))

        assert t("profile.yourData.request", lang=lang, email=support_email()) in text
        assert t("profile.yourData.terms", lang=lang) in text

    def test_offers_the_email_address_and_the_notice_and_nothing_else(self, profile):
        section = profile.data_section()

        hrefs = [a.get_dom_attribute("href") for a in section.find_elements(By.TAG_NAME, "a")]
        assert hrefs == [f"mailto:{support_email()}", "/privacy"]
        assert not section.find_elements(By.CSS_SELECTOR, "button, input, [role='button']")

    def test_profile_has_no_download_control(self, profile):
        assert _download_controls(profile.driver) == []

    def test_sits_above_account_deletion(self, profile):
        headings = [h.text for h in profile.driver.find_elements(By.CSS_SELECTOR, "main h2")]
        data = headings.index(t("profile.yourData.title"))
        assert headings[data + 1] == t("profile.dangerZone.title")

    @pytest.mark.parametrize("lang", list(LANGUAGES))
    def test_fits_the_screen_and_both_links_are_tappable(self, profile, lang):
        _switch_language(profile, lang)
        section = profile.data_section(lang)

        mobile.assert_no_horizontal_scroll(profile.driver)
        for anchor in section.find_elements(By.TAG_NAME, "a"):
            mobile.assert_tappable(profile.driver, anchor)

    def test_notice_link_opens_the_privacy_page_still_signed_in(self, profile):
        anchor = profile.data_section().find_element(*link("/privacy", scope="."))
        mobile.assert_tappable(profile.driver, anchor)
        anchor.click()

        profile.wait_for_url(r"/privacy$")
        PrivacyPage(profile.driver).wait_loaded()
        profile.open().wait_loaded()  # a signed-out visitor would be sent to /login

    def test_is_there_before_onboarding_is_finished(self, layout, layout_login, scenario):
        """The right to a copy does not depend on having answered the questions."""
        user = generate_random_user("py-data-new")
        api = ApiClient()
        api.sign_up(user["email"], user["password"], user["name"], user["username"]).raise_for_status()
        scenario.clients.append(api)
        layout_login(api)

        section = ProfilePage(layout).open().data_section()

        assert support_email() in section.text


# --- the privacy notice -----------------------------------------------------------------


class TestPrivacyNotice:
    @pytest.mark.parametrize("lang", list(LANGUAGES))
    def test_signed_out_visitor_gets_every_section(self, layout, lang):
        page = PrivacyPage(layout).open().wait_loaded()
        _switch_language(page, lang)
        page.wait_loaded(lang)

        assert page.path_and_query == "/privacy"
        assert page.section_headings() == [t(f"privacy.{s}.title", lang=lang) for s in SECTIONS]

    @pytest.mark.parametrize("lang", list(LANGUAGES))
    def test_says_requests_are_answered_by_hand_without_a_download(self, layout, lang):
        page = PrivacyPage(layout).open().wait_loaded()
        _switch_language(page, lang)
        page.wait_loaded(lang)
        text = page.text()

        assert t("privacy.rights.access", lang=lang, email=support_email()) in text
        assert t("privacy.rights.answer", lang=lang) in text
        assert _download_controls(layout) == []
        assert not layout.find_elements(By.CSS_SELECTOR, "main button")

    def test_contact_and_complaint_links_point_to_the_right_places(self, layout):
        page = PrivacyPage(layout).open().wait_loaded()
        hrefs = [a.get_dom_attribute("href") for a in page.links()]

        mails = [h for h in hrefs if h.startswith("mailto:")]
        assert mails and set(mails) == {f"mailto:{support_email()}"}
        assert "https://uoou.gov.cz" in hrefs
        assert "https://osmfoundation.org/wiki/Privacy_Policy" in hrefs
        # Leaving the notice for another site must not replace it.
        for anchor in page.links():
            if anchor.get_dom_attribute("href").startswith("https://"):
                assert anchor.get_dom_attribute("target") == "_blank"

    @pytest.mark.parametrize("lang", list(LANGUAGES))
    def test_fits_the_screen_and_every_control_is_tappable(self, layout, lang):
        page = PrivacyPage(layout).open().wait_loaded()
        _switch_language(page, lang)
        page.wait_loaded(lang)

        mobile.assert_no_horizontal_scroll(layout)
        mobile.assert_all_controls_tappable(layout)

    @pytest.mark.parametrize("start", ["/", "/login", "/code-of-conduct"])
    def test_footer_link_opens_the_notice(self, layout, start):
        page = BasePage(layout).open(start)
        page.find_visible(By.CSS_SELECTOR, "main h1")
        anchor = page.find_visible(*link("/privacy", scope="//footer"))
        assert anchor.text == t("layout.privacy")
        mobile.assert_tappable(layout, anchor, "footer privacy link")
        page.click_element(anchor)

        page.wait_for_url(r"/privacy$")
        PrivacyPage(layout).wait_loaded()

    def test_sign_up_link_opens_a_new_tab_and_keeps_what_was_typed(self, layout):
        page = SignUpPage(layout).open()
        typed = {"name": "Rozepsany Formular", "email": "rozepsany@example.com"}
        for name, value in typed.items():
            page.type(By.NAME, name, value)
        # Put the keyboard away, as a user would to reach the link. The simulated one scrolls
        # back to the focused field a few frames after typing, which would move the link mid-tap.
        mobile.blur(layout)
        anchor = page.find_visible(By.CSS_SELECTOR, "main a[href='/privacy']")
        mobile.assert_tappable(layout, anchor, "privacy notice link on sign-up")
        form_tab = layout.current_window_handle

        anchor.click()  # a real click: a scripted one would not prove the link works

        WebDriverWait(layout, 10).until(EC.number_of_windows_to_be(2))
        layout.switch_to.window(next(h for h in layout.window_handles if h != form_tab))
        WebDriverWait(layout, 10).until(EC.url_to_be(f"{FRONTEND_URL}/privacy"))
        PrivacyPage(layout).wait_loaded()
        layout.close()
        layout.switch_to.window(form_tab)
        assert {name: page.field(name).get_attribute("value") for name in typed} == typed


# --- no self-service export (API) -------------------------------------------------------


class TestNoSelfServiceExport:
    def test_api_documents_no_way_for_a_user_to_export_data(self):
        paths = requests.get(f"{BACKEND_URL}/api/docs-json", timeout=10).json()["paths"]

        own_reads = sorted(p for p, ops in paths.items() if p.startswith("/api/me") and "get" in ops)
        # Status reads only (#257 student, #253 billing); none of them returns the stored data.
        assert own_reads == ["/api/me/billing", "/api/me/profile", "/api/me/student"]
        exports = sorted(p for p in paths if "export" in p.lower() or "download" in p.lower())
        assert exports == ["/api/admin/export/{dataset}"]

    @pytest.mark.parametrize(
        "path", ["/me", "/me/export", "/me/data", "/me/download", "/me/profile/export", "/export"]
    )
    def test_guessable_export_routes_do_not_exist(self, scenario, path):
        _, api = scenario.user("py-data-api")

        response = api.session.get(f"{BACKEND_URL}/api{path}", timeout=10)

        assert response.status_code == 404, response.text[:300]

    @pytest.mark.parametrize("dataset", ["feed", "memberships", "kvintets", "users"])
    def test_matching_csv_is_closed_to_everyone_but_the_admin(self, scenario, dataset):
        _, api = scenario.user("py-data-csv")
        url = f"{BACKEND_URL}/api/admin/export/{dataset}"

        assert requests.get(url, timeout=10).status_code == 401
        assert api.session.get(url, timeout=10).status_code == 403
