"""Forming kvintet: voting to start (#50) and leaving (#97, #124).

Every test builds its own kvintet from fresh users; the seeded ones are never changed.
"""

import pytest

from ..helpers.api_client import ApiClient
from ..helpers.i18n import t
from ..helpers.test_data import SEEDED_USERS
from ..pages.kvintet_page import KvintetPage
from ..pages.overview_page import OverviewPage


def _signed_in_kvintet(driver, login_as, api):
    """Voting and leaving live on the kvintet page, not on Home."""
    login_as(api)
    return KvintetPage(driver).open()


class TestVoting:
    def test_with_two_members_there_is_nothing_to_vote_on_yet(self, driver, login_as, scenario):
        _, _, people = scenario.forming_kvintet(2)
        page = _signed_in_kvintet(driver, login_as, people[0][1])

        page.wait_for_heading(t("overview.forming.heading"))
        page.wait_for_text(t("overview.forming.waitingTitle"))
        assert not page.can_vote(timeout=1)

    def test_member_votes_to_start(self, driver, login_as, scenario):
        _, _, people = scenario.forming_kvintet(3)
        api = people[0][1]
        page = _signed_in_kvintet(driver, login_as, api)

        page.wait_for_text(t("overview.forming.canVoteTitle"))
        page.vote()

        page.wait_for_text(t("kvintet.vote.voted"))
        assert not page.can_vote(timeout=1)
        status = api.get_my_kvintet().json()["voteStatus"]
        assert status["userHasVoted"] is True and status["votedCount"] == 1
        page.wait_for_text(
            t("overview.forming.seatsStatus", seats=3, capacity=5, voted=1, total=3)
        )

    def test_last_vote_starts_the_kvintet(self, driver, login_as, scenario):
        """When everyone has agreed, the kvintet starts and the member sees 'Kvintet begins'."""
        kvintet_id, proposal, people = scenario.forming_kvintet(3)
        for _, other in people[1:]:
            other.vote()

        page = _signed_in_kvintet(driver, login_as, people[0][1])
        page.vote()

        page.wait_for_url(r"/kvintet/begins")
        page.wait_for_text(t("kvintet.begins.title.three"))
        assert people[0][1].get_my_kvintet().json()["status"] == "ACTIVE"

    def test_names_stay_hidden_until_the_kvintet_starts(self, driver, login_as, scenario):
        _, _, people = scenario.forming_kvintet(3)
        page = _signed_in_kvintet(driver, login_as, people[0][1])

        page.wait_for_text(t("overview.forming.whoSubtitle"))
        text = page.main_text()
        assert people[1][0]["name"] not in text
        assert people[2][0]["name"] not in text

    def test_someone_joining_resets_the_votes(self, driver, login_as, scenario):
        kvintet_id, _, people = scenario.forming_kvintet(3)
        people[0][1].vote()
        newcomer, newcomer_api = scenario.user("py-newcomer")
        newcomer_api.join_kvintet(kvintet_id)

        page = _signed_in_kvintet(driver, login_as, people[0][1])
        page.wait_for_text(t("overview.forming.canVoteTitle"))
        assert page.can_vote()
        assert people[0][1].get_my_kvintet().json()["voteStatus"]["votedCount"] == 0


class TestLeaving:
    def test_cancel_keeps_the_membership(self, driver, login_as, scenario):
        _, _, people = scenario.forming_kvintet(2)
        page = _signed_in_kvintet(driver, login_as, people[0][1])

        page.wait_for_heading(t("overview.forming.heading"))
        page.open_leave_dialog()
        page.cancel_leave()

        page.wait_for_heading(t("overview.forming.heading"))
        assert people[0][1].get_my_kvintet().status_code == 200

    def test_confirm_leaves_and_offers_other_kvintets(self, driver, login_as, scenario):
        _, proposal, people = scenario.forming_kvintet(2)
        api = people[0][1]
        page = _signed_in_kvintet(driver, login_as, api)

        page.wait_for_heading(t("overview.forming.heading"))
        page.open_leave_dialog()
        page.confirm_leave()

        page.wait_for_text(t("overview.noKvintet.leftNotice", title=proposal["title"]))
        assert api.get_my_kvintet().status_code != 200
        # The other member is still there.
        assert len(people[1][1].get_my_kvintet().json()["members"]) == 1

    def test_leave_dialog_explains_votes_reset(self, driver, login_as, scenario):
        _, _, people = scenario.forming_kvintet(2)
        page = _signed_in_kvintet(driver, login_as, people[0][1])

        dialog = page.open_leave_dialog()
        assert t("kvintet.dialog.leaveTitle") in dialog.text
        assert t("kvintet.dialog.leaveLastMemberDescription") not in dialog.text
        page.cancel_leave()


class TestLeavingAsTheLastMember:
    """#124: the leave dialog tells the last member the kvintet is removed."""

    @pytest.fixture
    def onlooker(self):
        """Seeded Lenka, signed in through the API, only to read the feed."""
        api = ApiClient()
        api.sign_in(SEEDED_USERS["LENKA_MALA"]["email"], SEEDED_USERS["LENKA_MALA"]["password"])
        return api

    def test_last_member_is_warned_and_kvintet_disappears(self, driver, login_as, scenario, onlooker):
        _, proposal, people = scenario.forming_kvintet(1)
        page = _signed_in_kvintet(driver, login_as, people[0][1])

        dialog = page.open_leave_dialog()
        assert t("kvintet.dialog.leaveLastMemberDescription") in dialog.text
        page.confirm_leave()

        body = onlooker.session.get(onlooker._url("/kvintets/feed")).json()
        feed = body["items"] if isinstance(body, dict) else body
        assert proposal["title"] not in [k["title"] for k in feed]


class TestHomeLeadsToTheKvintet:
    def test_forming_hero_opens_the_kvintet_page(self, driver, login_as, scenario):
        _, proposal, people = scenario.forming_kvintet(3)
        login_as(people[0][1])
        overview = OverviewPage(driver).open()

        overview.wait_for_hero(proposal["title"], "overview.hero.eyebrowForming")
        overview.open_kvintet()

        overview.wait_for_url(r"/kvintet$")
        KvintetPage(driver).wait_for_heading(t("overview.forming.heading"))
