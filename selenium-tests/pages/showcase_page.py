from selenium.webdriver.common.by import By
from pages.base_page import BasePage


class ShowcasePage(BasePage):
    def open(self):
        self.visit("/showcase")
        self.wait_visible(*self.by_testid("stat-approved-count"))

    def filter_sdg(self, sdg_key: str):
        """sdg_key: 'all', 'sdg4', or 'sdg9'."""
        locator = self.by_testid(f"filter-sdg-{sdg_key}")
        btn = self.click(*locator)
        if "active" not in (btn.get_attribute("class") or ""):
            self.driver.execute_script("arguments[0].click();", btn)
        self.wait.until(
            lambda d: "active" in (d.find_element(*locator).get_attribute("class") or "")
        )

    def search(self, query: str):
        self.type_text(*self.by_testid("showcase-search"), query)

    def get_visible_project_titles(self):
        return self.driver.execute_script(
            "return Array.from(document.querySelectorAll('[data-testid=\"project-card\"]'))"
            ".map(el => el.getAttribute('data-project-title'));"
        )

    def inspect_project_by_title(self, title: str):
        card = self.wait_visible(
            By.CSS_SELECTOR, f'[data-testid="project-card"][data-project-title="{title}"]'
        )
        btn = card.find_element(By.CSS_SELECTOR, '[data-testid="inspect-project-btn"]')
        self.click_element(btn)
        return self.wait_visible(*self.by_testid("project-detail-modal"))

    def close_modal(self):
        self.click(*self.by_testid("close-modal-btn"))

    def get_project_score(self, title: str):
        card = self.wait_visible(
            By.CSS_SELECTOR, f'[data-testid="project-card"][data-project-title="{title}"]'
        )
        return card.find_element(By.CSS_SELECTOR, '[data-testid="project-avg-score"]').text

    def has_qr_badge(self, title: str) -> bool:
        card = self.wait_visible(
            By.CSS_SELECTOR, f'[data-testid="project-card"][data-project-title="{title}"]'
        )
        return len(card.find_elements(By.CSS_SELECTOR, '[data-testid="project-qr-badge"]')) > 0
