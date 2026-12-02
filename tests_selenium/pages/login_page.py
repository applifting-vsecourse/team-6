from selenium.webdriver.common.by import By

from .base_page import BasePage


class LoginPage(BasePage):
    path = "/login"
    SUBMIT = (By.CSS_SELECTOR, "main button[type='submit']")
    FORM = (By.CSS_SELECTOR, "main form")
    # The desktop picture beside the form: a kvintet with free seats.
    COVER = (By.CSS_SELECTOR, "main [data-cover]")
    TAKEN_SEATS = (By.CSS_SELECTOR, "main [data-cover] [data-seat='member']")
    FREE_SEATS = (By.CSS_SELECTOR, "main [data-cover] [data-seat='free']")

    def login(self, email, password):
        self.type(By.NAME, "email", email)
        self.type(By.NAME, "password", password)
        self.click(*self.SUBMIT)

    def cover_is_beside_the_form(self):
        form = self.find_visible(*self.FORM).rect
        cover = self.find_visible(*self.COVER).rect
        return cover["x"] >= form["x"] + form["width"]
