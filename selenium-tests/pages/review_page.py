from selenium.webdriver.common.by import By
from pages.base_page import BasePage


class ReviewPage(BasePage):
    def open(self):
        self.visit("/reviews")
        self.wait_visible(*self.by_testid("review-queue-row"))

    def _find_row(self, title: str):
        return self.wait_visible(
            By.CSS_SELECTOR, f'[data-testid="review-queue-row"][data-project-title="{title}"]'
        )

    def open_rubric(self, title: str):
        row = self._find_row(title)
        btn = row.find_element(By.CSS_SELECTOR, '[data-testid="open-review-btn"]')
        self.click_element(btn)
        self.wait_visible(*self.by_testid("rubric-evaluation-form"))

    def set_criterion_score(self, criterion_key: str, score: int, comment: str = ""):
        self.click(*self.by_testid(f"score-{criterion_key}-{score}"))
        if comment:
            self.type_text(*self.by_testid(f"comment-{criterion_key}"), comment)

    def get_live_weighted_score(self) -> str:
        return self.wait_visible(*self.by_testid("live-weighted-score")).text

    def submit_evaluation(
        self,
        overall_feedback: str,
        strengths: str,
        improvements: str,
        decision: str,
    ):
        self.type_text(*self.by_testid("review-overall-feedback"), overall_feedback)
        self.type_text(*self.by_testid("review-strengths"), strengths)
        self.type_text(*self.by_testid("review-improvements"), improvements)

        if decision == "Approve":
            self.click(*self.by_testid("decision-approve"))
        else:
            self.click(*self.by_testid("decision-revisions"))

        self.click(*self.by_testid("submit-review-btn"))
        self.wait_visible(*self.by_testid("review-success"))

    def get_project_status(self, title: str) -> str:
        row = self._find_row(title)
        return row.find_element(By.CSS_SELECTOR, '[data-testid="project-status-badge"]').text.strip()
