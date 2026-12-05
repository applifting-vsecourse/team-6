"""Info pages and 404 (#110), theme (#55), language (#31) and the phone menu (#88, #113)."""

import time

from selenium.webdriver.common.by import By

from ..helpers.i18n import t, xp
from ..pages.base_page import DIALOG, BasePage, link


class TestInfoPages:
    def test_how_it_works_page(self, driver):
        page = BasePage(driver).open("/")
        page.click(*link("/how-it-works", scope="//footer"))
        page.wait_for_url(r"/how-it-works")
        page.wait_for_text(t("howItWorks.step1Title"))

    def test_code_of_conduct_page(self, driver):
        page = BasePage(driver).open("/code-of-conduct")
        page.find_visible(By.XPATH, f"//main//h1[normalize-space()={xp(t('codeOfConduct.title'))}]")
        page.wait_for_text(t("codeOfConduct.rule2"))

    def test_unknown_route_shows_not_found(self, driver):
        page = BasePage(driver).open("/this-page-does-not-exist")
        page.wait_for_text(t("errors.pageNotFound"))


class TestThemeAndLanguage:
    def test_theme_toggle_switches_and_persists(self, driver):
        """The starting theme follows the OS colour scheme; the toggle flips it and is remembered."""
        page = BasePage(driver).open("/")
        page.find_visible(By.CSS_SELECTOR, "main h1")
        started_dark = page.is_dark()

        page.toggle_theme()
        assert page.is_dark() is not started_dark
        driver.refresh()
        page.find_visible(By.CSS_SELECTOR, "main h1")
        assert page.is_dark() is not started_dark

        page.toggle_theme()
        assert page.is_dark() is started_dark

    def test_language_switch_to_english_and_back(self, driver):
        page = BasePage(driver).open("/")
        assert page.html_lang() == "cs"

        page.switch_language("English")
        page.wait_for_text(t("landing.heroTitle1", lang="en"))
        assert page.html_lang() == "en"
        driver.refresh()
        page.wait_for_text(t("landing.heroTitle1", lang="en"))

        page.switch_language("Čeština")
        page.wait_for_text(t("landing.heroTitle1", lang="cs"))
        assert page.html_lang() == "cs"


class TestPhoneMenu:
    def test_hamburger_menu_opens_navigation_sheet(self, mobile_driver):
        page = BasePage(mobile_driver).open("/")
        page.click(By.CSS_SELECTOR, f"header button[aria-label={xp(t('layout.openMenu'))}]")

        sheet = page.find_visible(By.XPATH, DIALOG)
        time.sleep(0.6)  # the sheet slides in; a tap on a moving row lands on its neighbour
        for href in ("/signup", "/login", "/how-it-works", "/code-of-conduct"):
            assert sheet.find_elements(*link(href, scope="."))

        page.click(*link("/how-it-works", scope=DIALOG))
        page.wait_for_url(r"/how-it-works")
        page.wait_until_gone(By.XPATH, DIALOG)

    def test_theme_can_be_switched_from_the_phone_menu(self, mobile_driver):
        page = BasePage(mobile_driver).open("/")
        page.click(By.CSS_SELECTOR, f"header button[aria-label={xp(t('layout.openMenu'))}]")
        target = "common.themeLight" if page.is_dark() else "common.themeDark"
        page.click(By.XPATH, f"{DIALOG}//button[@role='radio'][normalize-space()={xp(t(target))}]")
        assert page.is_dark() is (target == "common.themeDark")

    def test_desktop_nav_is_replaced_by_the_menu_button(self, mobile_driver):
        page = BasePage(mobile_driver).open("/")
        page.find_visible(By.CSS_SELECTOR, f"header button[aria-label={xp(t('layout.openMenu'))}]")
        assert not page.find_all_visible(By.CSS_SELECTOR, "header button[aria-label='English']")


def getComputedStyle_pointer_events(driver, element):
    return driver.execute_script("return getComputedStyle(arguments[0]).pointerEvents", element)


class TestCornerBackground:
    """The warm decorative corner background (#195): two big shapes, aria-hidden, themed by tokens."""

    BACKGROUND = (By.CSS_SELECTOR, "main [data-testid='corner-background']")

    def _shape_colours(self, driver):
        return driver.execute_script(
            "return [...document.querySelectorAll(\"[data-testid='corner-background'] svg\")]"
            ".filter(s => s.getBoundingClientRect().width > 0)"
            ".map(s => getComputedStyle(s).color)"
        )

    def test_is_decorative_and_sits_behind_the_content(self, driver):
        page = BasePage(driver).open("/code-of-conduct")
        background = page.find(*self.BACKGROUND)
        assert background.get_attribute("aria-hidden") == "true"
        assert getComputedStyle_pointer_events(driver, background) == "none"
        # The two big blobs show at 1280 wide; the small ones need 1440 so they stay out of the content.
        assert len(self._shape_colours(driver)) == 2

    def test_colours_come_from_tokens_in_both_themes(self, driver):
        page = BasePage(driver).open("/code-of-conduct")
        page.find(*self.BACKGROUND)
        light = self._shape_colours(driver)
        page.toggle_theme()
        assert self._shape_colours(driver) == light  # Figma uses the same hues in the dark frames
        assert light == ["rgb(255, 214, 194)", "rgb(250, 204, 214)"]
