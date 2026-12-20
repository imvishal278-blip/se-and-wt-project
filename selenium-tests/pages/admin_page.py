from selenium.webdriver.common.by import By
from pages.base_page import BasePage


class AdminPage(BasePage):
    def open(self):
        self.visit("/admin")

    def is_forbidden_visible(self) -> bool:
        el = self.wait_visible(*self.by_testid("admin-forbidden"))
        return "Access denied" in el.text

    def open_users_tab(self):
        self.click(*self.by_testid("tab-users"))
        return self.wait_visible(*self.by_testid("admin-users-table"))

    def open_assignments_tab(self):
        self.click(*self.by_testid("tab-assignments"))
        self.wait_visible(*self.by_testid("reviewer-workload-card"))

    def _find_project_row(self, title: str):
        return self.wait_visible(
            By.CSS_SELECTOR, f'[data-testid="admin-project-row"][data-project-title="{title}"]'
        )

    def assign_reviewer(self, project_title: str, reviewer_username: str):
        self.wait_visible(*self.by_testid("reviewer-workload-card"))
        row = self._find_project_row(project_title)
        checkbox = row.find_element(
            By.CSS_SELECTOR,
            f'[data-testid="assign-reviewer-checkbox"][data-reviewer-username="{reviewer_username}"]',
        )
        if not checkbox.is_selected():
            self.click_element(checkbox)

        assign_btn = row.find_element(By.CSS_SELECTOR, '[data-testid="assign-reviewers-btn"]')
        self.click_element(assign_btn)
        self.wait_visible(*self.by_testid("admin-success"))

    def get_project_status(self, project_title: str) -> str:
        row = self._find_project_row(project_title)
        return row.find_element(By.CSS_SELECTOR, '[data-testid="project-status-badge"]').text.strip()
