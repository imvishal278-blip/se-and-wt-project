from selenium.webdriver.common.by import By
from pages.base_page import BasePage


class DashboardPage(BasePage):
    def open(self):
        self.visit("/dashboard")
        self.wait_visible(*self.by_testid("dashboard-new-project-btn"))

    def _find_row(self, title: str):
        return self.wait_visible(
            By.CSS_SELECTOR, f'[data-testid="student-project-row"][data-project-title="{title}"]'
        )

    def get_project_status(self, title: str) -> str:
        row = self._find_row(title)
        return row.find_element(By.CSS_SELECTOR, '[data-testid="project-status-badge"]').text.strip()

    def get_project_version(self, title: str) -> str:
        row = self._find_row(title)
        return row.find_element(By.CSS_SELECTOR, '[data-testid="project-version-chip"]').text.strip()

    def submit_revision(self, title: str, summary: str, changes_made: str):
        row = self._find_row(title)
        btn = row.find_element(By.CSS_SELECTOR, '[data-testid="open-revision-btn"]')
        self.click_element(btn)

        self.wait_visible(*self.by_testid("revision-form"))
        self.type_text(*self.by_testid("revision-summary-input"), summary)
        self.type_text(*self.by_testid("revision-changes-input"), changes_made)
        self.click(*self.by_testid("submit-revision-btn"))
        self.wait_visible(*self.by_testid("dashboard-success-msg"))
