from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys

from ..helpers.i18n import t, xp
from .base_page import BasePage, wait_for_js


class ChatPage(BasePage):
    path = "/kvintet/messages"
    INPUT = (By.ID, "chat-message")
    SEND = (By.CSS_SELECTOR, "main button[type='submit']")
    MESSAGES = (By.CSS_SELECTOR, "main li")

    def wait_loaded(self):
        self.find_visible(*self.INPUT)
        self.wait_for_text(t("chat.system.kvintetStarted"))
        return self

    def write(self, text):
        self.type(*self.INPUT, text)

    def send(self, text):
        self.write(text)
        self.click(*self.SEND)

    def send_with_enter(self, text):
        self.write(text)
        self.find(*self.INPUT).send_keys(Keys.ENTER)

    def message_count(self):
        return len(self.find_all_visible(*self.MESSAGES))

    def wait_for_message(self, text):
        return self.find_visible(By.XPATH, f"//main//li[contains(normalize-space(), {xp(text)})]")

    def input_value(self):
        return self.find(*self.INPUT).get_attribute("value")

    FIND_DATE = (By.XPATH, f"//main//button[normalize-space()={xp(t('chat.poll.findDate'))}]")
    DAY_BUTTONS = (
        By.XPATH,
        "//*[@data-slot='popover-content']//button[@data-day and not(@disabled)]",
    )
    _PICKERS = "const p = [...document.querySelectorAll(\"[data-slot='popover-content']\")];"
    POLL_BOXES = (By.XPATH, "//main//*[@role='group']//*[@role='checkbox']")

    def open_poll_sheet(self):
        self.click(*self.FIND_DATE)
        self.find_visible(By.XPATH, f"//*[@role='dialog']//*[normalize-space()={xp(t('chat.poll.sheet.title'))}]")

    def pick_day(self, row, offset):
        """Opens the day picker of the row-th option (1-based) and picks the offset-th enabled day."""
        self.click(By.XPATH, f"//*[@role='dialog']//li[{row}]//button[contains(., {xp(t('chat.poll.sheet.pickDay'))})]")
        # Wait for the fade-in to end: a day looked at while the picker is still transparent counts
        # as hidden, which shifts every offset after it.
        wait_for_js(
            self.driver,
            f"{self._PICKERS} return p.length === 1 && p[0].getAnimations().every(a => a.playState === 'finished')",
            "the day picker did not open",
        )
        days = self.find_all_visible(*self.DAY_BUTTONS)
        self.click_element(days[offset])
        self.find(By.TAG_NAME, "body").send_keys(Keys.ESCAPE)
        wait_for_js(self.driver, f"{self._PICKERS} return p.length === 0", "the day picker did not close")

    def post_poll(self):
        self.click(By.XPATH, f"//*[@role='dialog']//button[normalize-space()={xp(t('chat.poll.sheet.submit'))}]")

    def poll_boxes(self):
        return self.find_all_visible(*self.POLL_BOXES)
