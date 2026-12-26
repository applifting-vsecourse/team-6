from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

from ..helpers.i18n import t, xp
from .base_page import BasePage


class AdminPage(BasePage):
    path = "/admin"

    def wait_loaded(self):
        self.find_visible(By.XPATH, f"//main//h2[normalize-space()={xp(t('admin.funnel.title'))}]")
        return self

    def funnel(self):
        """The funnel's list. Found by its heading: the partner venues (#293) are a list above it."""
        return self.find_visible(
            By.XPATH, f"//main//h2[normalize-space()={xp(t('admin.funnel.title'))}]/following-sibling::ul"
        )

    def kvintet_rows_on_all_pages(self):
        """Counts the rows of the kvintet list page by page, from the first page to the last."""
        next_page = f"//main//nav//button[normalize-space()={xp(t('admin.list.pagination.next'))}]"
        total = 0
        while True:
            rows = self.driver.find_elements(By.CSS_SELECTOR, "main [data-group]")
            total += len(rows)
            buttons = self.driver.find_elements(By.XPATH, next_page)
            if not buttons or not buttons[0].is_enabled():
                return total
            self.click_element(buttons[0])
            WebDriverWait(self.driver, self.timeout).until(EC.staleness_of(rows[0]))
