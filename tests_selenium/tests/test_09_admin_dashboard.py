"""Admin account, pilot overview (#112, redesigned in #193) and the admin's phone menu (#159)."""

import time

import pytest
from selenium.webdriver.common.by import By

from ..helpers import mobile
from ..helpers.api_client import ApiClient
from ..helpers.i18n import t, xp
from ..helpers.test_data import FRONTEND_URL, SEEDED_USERS
from ..pages.admin_page import AdminPage
from ..pages.base_page import DIALOG, wait_for_js


def _admin_api():
    api = ApiClient()
    api.sign_in(SEEDED_USERS["ADMIN"]["email"], SEEDED_USERS["ADMIN"]["password"])
    return api


def _stats(api):
    return api.session.get(api._url("/admin/stats")).json()


def _wait_for_numbers(drv):
    AdminPage(drv).open().wait_loaded()
    wait_for_js(
        drv,
        "return document.querySelectorAll('main [data-group]').length > 0",
        "the kvintet list did not load",
        15,
    )
    time.sleep(0.5)


class TestAdminDashboard:
    def test_admin_sees_tiles_funnel_and_list(self, user_admin):
        page = AdminPage(user_admin).open().wait_loaded()
        for key in (
            "admin.tiles.registered",
            "admin.tiles.onboarded",
            "admin.tiles.activeToday",
            "admin.tiles.inKvintet",
            "admin.funnel.title",
            "admin.funnel.inActive",
            "admin.list.title",
        ):
            page.wait_for_text(t(key))

    def test_tiles_and_funnel_match_the_stats_api(self, user_admin):
        users = _stats(_admin_api())["users"]
        _wait_for_numbers(user_admin)
        tiles = user_admin.execute_script(
            "return [...document.querySelectorAll('main [data-slot=card] > p:nth-child(2)')].map((e) => e.textContent.trim())"
        )
        assert tiles == [
            str(users["registered"]),
            str(users["onboarded"]),
            str(users["activeToday"]),
            str(users["inKvintet"]),
        ]
        funnel = user_admin.execute_script(
            "return [...document.querySelectorAll('main ul')][0].innerText"
        )
        assert str(users["inActiveKvintet"]) in funnel

    def test_list_shows_every_kvintet_and_filters_by_chip(self, user_admin):
        kvintets = _stats(_admin_api())["kvintets"]
        _wait_for_numbers(user_admin)
        rows = lambda: user_admin.find_elements(By.CSS_SELECTOR, "main [data-group]")
        assert len(rows()) == len(kvintets)
        active = sum(1 for k in kvintets if k["status"] == "ACTIVE")
        AdminPage(user_admin).click(
            By.XPATH,
            f"//main//button[starts-with(normalize-space(), {xp(t('admin.list.filters.active', n='').strip())})]",
        )
        wait_for_js(
            user_admin,
            f"return document.querySelectorAll('main [data-group]').length === {active}"
            f" && [...document.querySelectorAll('main [data-group]')].every((r) => r.dataset.group === 'active')",
            "the Active chip did not filter the list",
        )

    def test_new_kvintet_appears_with_its_seats_and_no_member_names(self, scenario, user_admin):
        _, proposal, _ = scenario.forming_kvintet(members=2)
        _wait_for_numbers(user_admin)
        text = user_admin.find_element(By.TAG_NAME, "main").text
        assert proposal["title"] in text
        seats = user_admin.find_elements(
            By.XPATH, f"//main//*[@role='img'][@aria-label={xp(t('admin.list.seats', taken=2, total=5))}]"
        )
        assert seats, "no row shows 2 of 5 seats taken"
        assert "@" not in text

    def test_new_registration_is_counted(self, scenario):
        admin = _admin_api()
        before = _stats(admin)["users"]["registered"]
        scenario.user("py-admin-count")
        assert _stats(admin)["users"]["registered"] == before + 1

    def test_admin_link_is_in_the_admin_header_only(self, user_admin):
        AdminPage(user_admin).open().wait_loaded()
        assert user_admin.find_elements("css selector", "header a[href='/admin']")


class TestAdminAccess:
    def test_regular_user_gets_not_found(self, user_no_kvintet):
        user_no_kvintet.get(f"{FRONTEND_URL}/admin")
        page = AdminPage(user_no_kvintet)
        page.wait_for_text(t("errors.pageNotFound"))
        assert not page.has_text(t("admin.funnel.title"), timeout=1)
        assert not user_no_kvintet.find_elements("css selector", "header a[href='/admin']")

    @pytest.mark.parametrize("who, status", [("anonymous", 401), ("member", 403)])
    def test_stats_api_is_admin_only(self, who, status):
        api = ApiClient()
        if who == "member":
            api.sign_in(SEEDED_USERS["LENKA_MALA"]["email"], SEEDED_USERS["LENKA_MALA"]["password"])
        assert api.session.get(api._url("/admin/stats")).status_code == status


@pytest.mark.mobile
class TestAdminOnPhone:
    @pytest.fixture
    def admin_phone(self, phone, phone_login):
        phone_login(SEEDED_USERS["ADMIN"])  # read-only: these tests only look
        return phone

    def test_overview_fits_on_a_phone(self, admin_phone):
        """#193: no phone design yet; the desktop layout only has to stack and not overflow."""
        _wait_for_numbers(admin_phone)
        mobile.assert_no_horizontal_scroll(admin_phone)
        mobile.assert_all_controls_tappable(admin_phone)

    def test_menu_fits_on_one_screen_without_scrolling(self, admin_phone):
        """#159: with the extra Admin row the menu used to need scrolling on a phone.

        The seeded admin has not onboarded, so keeps the menu rather than the tab bar (#197)."""
        page = AdminPage(admin_phone).open().wait_loaded()
        page.click(By.CSS_SELECTOR, f"header button[aria-label={xp(t('layout.openMenu'))}]")
        sheet = page.find_visible(By.XPATH, DIALOG)
        time.sleep(0.6)  # the sheet slides in
        assert sheet.find_elements(By.XPATH, ".//a[@href='/admin']"), "the Admin row is missing from the menu"
        body = sheet.find_element(By.XPATH, ".//div[contains(@class, 'overflow-y-auto')]")
        hidden = admin_phone.execute_script("return arguments[0].scrollHeight - arguments[0].clientHeight", body)
        assert hidden <= 1, f"the admin menu needs scrolling: {hidden}px do not fit on the screen"
        mobile.assert_all_controls_tappable(admin_phone, scope=sheet)

        page.click(By.XPATH, f"{DIALOG}//a[@href='/overview']")
        page.wait_for_url(r"/overview")
        page.wait_until_gone(By.XPATH, DIALOG)
