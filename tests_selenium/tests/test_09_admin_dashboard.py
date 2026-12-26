"""Admin account, pilot overview (#112, redesigned in #193, phone layout #241) and the admin's phone menu (#159)."""

import json
import time

import pytest
from selenium.webdriver.common.by import By

from ..helpers import mobile
from ..helpers.api_client import ApiClient
from ..helpers.i18n import t, xp
from ..helpers.test_data import FRONTEND_URL, SEEDED_USERS
from ..pages.admin_page import AdminPage
from ..pages.base_page import DIALOG, wait_for_js


# Rows on one page of the kvintet list (KvintetList.tsx).
PAGE_SIZE = 20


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


def _fake_kvintet(i, title, status="FORMING", members=3):
    return {
        "id": f"fake-{i}",
        "title": title,
        "category": "technology",
        "status": status,
        "members": members,
        "votingOpen": status == "FORMING" and 3 <= members < 5,
        "createdAt": "2025-01-01T00:00:00.000Z",
    }


def _fake_stats(drv, count, kvintets):
    """From the next page load on, `/admin/stats` answers with these numbers instead of the API's."""
    users = dict.fromkeys(
        ("registered", "registeredThisWeek", "onboarded", "activeToday", "inKvintet", "inActiveKvintet"), count
    )
    subscriptions = dict.fromkeys(
        ("paying", "payingThisWeek", "freeMonth", "freeMonthThisWeek", "students", "paymentFailed"), count
    )
    body = json.dumps({"users": users, "subscriptions": subscriptions, "kvintetsTotal": len(kvintets), "kvintets": kvintets})
    source = (
        "const real = window.fetch;"
        "window.fetch = (input, init) => String(input.url ?? input).includes('/admin/stats')"
        f" ? Promise.resolve(new Response({json.dumps(body)}, {{ headers: {{ 'Content-Type': 'application/json' }} }}))"
        " : real(input, init);"
    )
    drv.execute_cdp_cmd("Page.addScriptToEvaluateOnNewDocument", {"source": source})


def _assert_nothing_sticks_out(drv):
    """`main` clips its overflow, so the page never scrolls sideways: look at the boxes themselves."""
    wide = drv.execute_script(
        "return [...document.querySelectorAll('main > div:not([aria-hidden]) *')].filter((el) => {"
        "  const box = el.closest('[data-slot=card]');"
        "  const limit = box && box !== el ? box.getBoundingClientRect().right : window.innerWidth;"
        "  const r = el.getBoundingClientRect();"
        "  return r.width > 1 && r.right > limit + 0.5;"
        "}).slice(0, 5).map((el) => `<${el.tagName.toLowerCase()}> ${el.textContent.trim().slice(0, 40)}`)"
    )
    assert not wide, f"sticking out of the screen or its card: {wide}"


# The boxes of the parts M26 arranges differently from the desktop layout.
_LAYOUT_JS = """
const box = (el) => {
  const r = el.getBoundingClientRect();
  return {top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right)};
};
const all = (selector) => [...document.querySelectorAll(selector)];
const row = document.querySelector('main li[data-group]');
const [age, pill] = [...row.querySelectorAll(':scope > div:last-child > span')];
return {
  tiles: all('main [data-slot=card]').slice(0, 4).map(box),
  funnel: [...arguments[0].children].map((li) => [box(li.children[0]), box(li.children[1])]),
  row: {
    card: box(row.closest('[data-slot=card]')),
    title: box(row.firstElementChild),
    seats: box(row.querySelector(':scope > [role=img]')),
    age: box(age),
    pill: box(pill),
  },
  exports: all("main a[href*='/admin/export/']").map(box),
};
"""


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
        # The four tiles are the first cards; later cards (the list, the free-month links #256) are not tiles.
        tiles = user_admin.execute_script(
            "return [...document.querySelectorAll('main [data-slot=card]')].slice(0, 4).map((c) => c.querySelector(':scope > p:nth-child(2)')).map((e) => e.textContent.trim())"
        )
        assert tiles == [
            str(users["registered"]),
            str(users["onboarded"]),
            str(users["activeToday"]),
            str(users["inKvintet"]),
        ]
        assert str(users["inActiveKvintet"]) in AdminPage(user_admin).funnel().text

    def test_list_shows_every_kvintet_and_filters_by_chip(self, user_admin):
        kvintets = _stats(_admin_api())["kvintets"]
        _wait_for_numbers(user_admin)
        assert AdminPage(user_admin).kvintet_rows_on_all_pages() == len(kvintets)
        active = min(PAGE_SIZE, sum(1 for k in kvintets if k["status"] == "ACTIVE"))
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
        """#241 (M26): a visible title row, and nothing sticks out of the screen or its card."""
        _wait_for_numbers(admin_phone)
        heading = admin_phone.find_element(By.CSS_SELECTOR, "main h1")
        assert heading.text == t("nav.admin")
        title = mobile.rect(admin_phone, heading)
        assert title["bottom"] - title["top"] > 20, "the heading is still screen-reader only"
        updated = AdminPage(admin_phone).find_visible(
            By.XPATH, f"//main//p[starts-with(normalize-space(), {xp(t('admin.updated', time='').strip())})]"
        )
        time_box = mobile.rect(admin_phone, updated)
        assert time_box["left"] > title["right"] and time_box["top"] < title["bottom"], "'Updated' is not beside the title"
        mobile.assert_no_horizontal_scroll(admin_phone)
        _assert_nothing_sticks_out(admin_phone)
        # The seed fills more than one page; "Previous" is disabled on page 1, so it takes no taps.
        mobile.assert_all_controls_tappable(admin_phone, skip=(t("admin.list.pagination.previous"),))

    def test_blocks_follow_the_phone_design(self, admin_phone):
        """#241: 2x2 tiles, funnel labels above their bars, three-line rows, stacked exports."""
        _wait_for_numbers(admin_phone)
        layout = admin_phone.execute_script(_LAYOUT_JS, AdminPage(admin_phone).funnel())

        a, b, c, d = layout["tiles"]
        assert a["top"] == b["top"] and c["top"] == d["top"] > a["bottom"], f"tiles are not 2x2: {layout['tiles']}"
        assert a["left"] == c["left"] < b["left"] == d["left"]

        for label, bar in layout["funnel"]:
            assert label["bottom"] <= bar["top"], "a funnel label is not above its bar"

        row = layout["row"]
        seats, age, pill = row["seats"], row["age"], row["pill"]
        assert row["title"]["bottom"] <= seats["top"]
        assert age["top"] < seats["bottom"] and age["bottom"] > seats["top"], "the age is not on the seats line"
        assert abs(age["right"] - row["title"]["right"]) < 1, "the age is not at the right edge"
        assert pill["top"] >= seats["bottom"] and abs(pill["left"] - seats["left"]) < 1, "the pill is not below the seats"

        exports = layout["exports"]
        assert len(exports) == 4
        assert len({(e["left"], e["right"]) for e in exports}) == 1, "the export buttons differ in width"
        assert exports[0]["right"] - exports[0]["left"] >= row["card"]["right"] - row["card"]["left"] - 1
        assert all(x["bottom"] < y["top"] for x, y in zip(exports, exports[1:])), "the export buttons are not stacked"

    def test_huge_numbers_and_a_long_title_stay_inside(self, admin_phone):
        """#241: 5-digit counts, an endless title and a second page, which the seed cannot give."""
        _fake_stats(admin_phone, count=98765, kvintets=[_fake_kvintet(i, "Velmi dlouhý název kvintetu " * 8) for i in range(21)])
        _wait_for_numbers(admin_phone)
        assert admin_phone.execute_script(
            "return [...document.querySelectorAll('main [data-slot=card]')].slice(0, 4).map((c) => c.querySelector(':scope > p:nth-child(2)'))"
            ".every((p) => p.textContent.replace(/\\D/g, '') === '98765' && p.scrollWidth <= p.clientWidth)"
        ), "a tile number does not fit its card"
        assert admin_phone.execute_script(
            "const p = document.querySelector('main li[data-group] p'); return p.scrollWidth > p.clientWidth"
        ), "the long title is not truncated"
        mobile.assert_no_horizontal_scroll(admin_phone)
        _assert_nothing_sticks_out(admin_phone)
        # "Previous" is disabled on page 1, so it takes no taps.
        mobile.assert_all_controls_tappable(admin_phone, skip=(t("admin.list.pagination.previous"),))

    def test_english_filter_chips_share_one_row_at_390(self, admin_phone):
        """#241 (M26 is drawn in English); the longer Czech chips may wrap."""
        if admin_phone.execute_script("return window.innerWidth") < 390:
            pytest.skip("narrower phones may wrap the chips")
        # The counts the Figma frame shows: All 14, Active 5, Can vote 4, Waiting 5.
        members = [("ACTIVE", 5)] * 5 + [("FORMING", 3)] * 4 + [("FORMING", 1)] * 5
        _fake_stats(admin_phone, count=48, kvintets=[_fake_kvintet(i, "Kvintet", *m) for i, m in enumerate(members)])
        admin_phone.execute_script("localStorage.setItem('i18nextLng', 'en')")
        page = AdminPage(admin_phone).open()
        page.find_visible(By.XPATH, f"//main//h2[normalize-space()={xp(t('admin.funnel.title', lang='en'))}]")
        tops = admin_phone.execute_script(
            "return [...document.querySelectorAll('main [data-slot=toggle-group-item]')]"
            ".map((chip) => chip.getBoundingClientRect().top)"
        )
        assert len(tops) == 4 and len(set(tops)) == 1, f"the chips wrapped: {tops}"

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
