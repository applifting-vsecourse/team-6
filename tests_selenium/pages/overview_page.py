from selenium.webdriver.common.by import By

from ..helpers.i18n import t, xp
from .base_page import DIALOG, BasePage, button


class OverviewPage(BasePage):
    """Home (/overview): a greeting, one hero and a few small blocks. The kvintet itself is on /kvintet."""

    path = "/overview"
    HEADING = (By.CSS_SELECTOR, "main h1")

    def heading(self):
        return self.find_visible(*self.HEADING).text

    def wait_for_heading(self, text):
        self.find_visible(By.XPATH, f"//main//h1[normalize-space()={xp(text)}]")

    def main_text(self):
        return self.find_visible(By.TAG_NAME, "main").text

    # --- the hero ---------------------------------------------------------

    def wait_for_hero(self, title=None, eyebrow_key=None):
        """The hero is a section named by its title; `eyebrow_key` is e.g. "overview.hero.eyebrowForming"."""
        scope = f"//main//section[.//h2[normalize-space()={xp(title)}]]" if title else "//main//section"
        if eyebrow_key:
            scope += f"[.//p[normalize-space()={xp(t(eyebrow_key))}]]"
        return self.find_visible(By.XPATH, scope)

    def open_kvintet(self):
        """The hero's way into your own kvintet."""
        self.click(By.XPATH, f"//main//a[normalize-space()={xp(t('overview.hero.openKvintet'))}]")

    # --- no kvintet: details and joining ----------------------------------

    def open_details(self, title):
        """Opens the details view of a kvintet on Home (hero, 'Also for you' card or the phone deck)."""
        self.click(By.XPATH, f"//main//button[@aria-label={xp(t('kvintet.viewNamed', title=title))}]")
        return self.find_visible(By.XPATH, DIALOG)

    def join(self, title):
        """Joining is only possible in the details view."""
        dialog = self.open_details(title)
        self.click_element(dialog.find_element(*button(t("kvintet.details.join"), scope=".")))
