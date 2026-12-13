"""Date poll in the group chat (#196): create from the "Find a date" sheet, vote, confirm."""

import pytest
from selenium.webdriver.common.by import By

from ..helpers import mobile
from ..helpers.i18n import t, xp
from ..helpers.test_data import in_days
from ..pages.base_page import DIALOG, BasePage
from ..pages.chat_page import ChatPage


@pytest.fixture
def poll_scenario(driver, login_as, scenario):
    """An active kvintet; the first member is signed in. Returns the five (user, api) pairs."""
    _, _, people = scenario.active_kvintet("py-poll")
    login_as(people[0][1])
    return people


def _create_poll(api):
    resp = api.create_poll([in_days(3), in_days(4), in_days(5)])
    assert resp.status_code == 201, resp.text
    return resp.json()


class TestDatePoll:
    def test_member_creates_a_poll_from_the_find_a_date_sheet(self, driver, poll_scenario):
        people = poll_scenario
        chat = ChatPage(driver).open().wait_loaded()

        chat.open_poll_sheet()
        chat.pick_day(1, 1)
        chat.pick_day(2, 2)
        chat.post_poll()

        chat.wait_for_text(t("chat.poll.title"))
        assert len(chat.poll_boxes()) == 2
        messages = people[1][1].session.get(people[1][1]._url("/kvintets/mine/messages")).json()
        assert [m["kind"] for m in messages].count("POLL") == 1

    def test_sheet_asks_for_a_day_before_posting(self, driver, poll_scenario):
        chat = ChatPage(driver).open().wait_loaded()

        chat.open_poll_sheet()
        chat.post_poll()

        chat.wait_for_text(t("chat.poll.validation.incomplete"))
        assert chat.find_all_visible(By.XPATH, f"//main//*[normalize-space()={xp(t('chat.poll.title'))}]") == []

    def test_voting_ticks_the_option_and_updates_the_progress(self, driver, poll_scenario):
        people = poll_scenario
        poll = _create_poll(people[1][1])
        chat = ChatPage(driver).open().wait_loaded()
        chat.wait_for_text(t("chat.poll.progress", voted=0, total=5))

        chat.click_element(chat.poll_boxes()[1])

        chat.wait_for_text(t("chat.poll.progress", voted=1, total=5))
        assert chat.poll_boxes()[1].get_attribute("aria-checked") == "true"
        mine = [o["mine"] for o in people[0][1].get_poll(poll["id"])["options"]]
        assert mine == [False, True, False]

        chat.click_element(chat.poll_boxes()[1])  # untick: back to nobody
        chat.wait_for_text(t("chat.poll.progress", voted=0, total=5))

    def test_votes_of_the_others_appear_by_polling(self, driver, poll_scenario):
        people = poll_scenario
        poll = _create_poll(people[1][1])
        chat = ChatPage(driver).open().wait_loaded()
        chat.wait_for_text(t("chat.poll.progress", voted=0, total=5))

        assert people[2][1].vote_poll(poll["id"], [poll["options"][0]["id"]]).status_code == 200

        chat.find_visible(
            By.XPATH,
            f"//main//*[normalize-space()={xp(t('chat.poll.progress', voted=1, total=5))}]",
            timeout=30,
        )

    def test_creator_confirms_the_leading_date(self, driver, poll_scenario):
        people = poll_scenario
        poll = _create_poll(people[0][1])
        assert people[1][1].vote_poll(poll["id"], [poll["options"][2]["id"]]).status_code == 200
        chat = ChatPage(driver).open().wait_loaded()

        confirm = (By.XPATH, "//main//button[starts-with(normalize-space(), %s)]" % xp(t("chat.poll.confirm", date="").strip()))
        chat.click(*confirm)

        chat.wait_for_text(t("chat.poll.closedHint"))
        assert all(box.get_attribute("disabled") is not None for box in chat.poll_boxes())
        closed = people[0][1].get_poll(poll["id"])
        assert closed["status"] == "CLOSED"
        assert closed["chosenStartsAt"] == poll["options"][2]["startsAt"]

    def test_only_the_creator_sees_the_confirm_button(self, driver, poll_scenario):
        people = poll_scenario
        poll = _create_poll(people[1][1])
        assert people[2][1].vote_poll(poll["id"], [poll["options"][0]["id"]]).status_code == 200
        chat = ChatPage(driver).open().wait_loaded()
        chat.wait_for_text(t("chat.poll.progress", voted=1, total=5))

        prefix = t("chat.poll.confirm", date="").strip()
        assert chat.find_all_visible(By.XPATH, f"//main//button[starts-with(normalize-space(), {xp(prefix)})]") == []


class TestPollSheetLayout:
    def test_day_and_time_fields_line_up_inside_the_sheet(self, layout, layout_login, scenario):
        """The fix for Safari's oversized time field resets its native look everywhere; on the desktop
        and on phones the row must still fit the sheet and line up (iOS: test_16)."""
        _, _, people = scenario.active_kvintet("py-poll-layout")
        layout_login(people[0][1])
        chat = ChatPage(layout).open().wait_loaded()
        chat.open_poll_sheet()
        sheet = BasePage(layout).find_visible(By.XPATH, DIALOG)
        mobile.assert_day_and_time_rows_line_up(layout, sheet)
