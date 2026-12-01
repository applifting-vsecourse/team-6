"""The public privacy notice (#178)."""

from selenium.webdriver.common.by import By

from ..helpers.i18n import t, xp
from .base_page import BasePage

# The sections of the notice, in page order (keys under "privacy" in the locale files).
SECTIONS = (
    "controller",
    "data",
    "sensitive",
    "visibility",
    "services",
    "browser",
    "ranking",
    "retention",
    "rights",
    "complaint",
)


class PrivacyPage(BasePage):
    path = "/privacy"

    def wait_loaded(self, lang=None):
        title = xp(t("privacy.title", lang=lang))
        self.find_visible(By.XPATH, f"//main//h1[normalize-space()={title}]")
        return self

    def section_headings(self):
        return [h.text for h in self.driver.find_elements(By.CSS_SELECTOR, "main h2")]

    def text(self):
        """The whole notice as one line, so wrapped sentences can be searched."""
        return " ".join(self.driver.find_element(By.TAG_NAME, "main").text.split())

    def links(self):
        return self.driver.find_elements(By.CSS_SELECTOR, "main a[href]")
