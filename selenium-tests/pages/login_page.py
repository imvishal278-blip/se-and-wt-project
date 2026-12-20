from selenium.webdriver.common.by import By
from pages.base_page import BasePage


class LoginPage(BasePage):
    def open(self):
        self.visit("/")
        self.wait_visible(*self.by_testid("campus-login-gate"))

    def login_with_credentials(self, portal_role: str, username: str, password: str):
        """portal_role: 'student', 'reviewer', or 'admin'."""
        self.open()
        self.click(*self.by_testid(f"portal-tab-{portal_role}"))
        self.type_text(*self.by_testid("auth-email-input"), username)
        self.type_text(*self.by_testid("auth-password-input"), password)
        self.click(*self.by_testid("auth-submit-btn"))
        self.wait_visible(*self.by_testid("nav-user-role"))

    def login_as_demo(self, role: str):
        """Log in via one-click demo card ('student', 'reviewer', or 'admin')."""
        self.open()
        self.click(*self.by_testid(f"demo-login-{role}"))
        self.wait_visible(*self.by_testid("nav-user-role"))

    def register_new_user(self, name: str, username: str, email: str, password: str, role: str = "student"):
        self.open()
        self.click(*self.by_testid("tab-register"))
        self.type_text(*self.by_testid("auth-name-input"), name)
        self.type_text(*self.by_testid("reg-username-input"), username)
        self.type_text(*self.by_testid("reg-email-input"), email)
        self.type_text(*self.by_testid("reg-password-input"), password)
        self.click(*self.by_testid("register-submit-btn"))
        self.wait_visible(*self.by_testid("nav-user-role"))

    def logout(self):
        logout_buttons = self.driver.find_elements(By.CSS_SELECTOR, '[data-testid="nav-logout"]')
        if logout_buttons:
            self.click_element(logout_buttons[0])
            self.wait_visible(*self.by_testid("campus-login-gate"))
