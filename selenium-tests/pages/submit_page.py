from pages.base_page import BasePage


class SubmitPage(BasePage):
    def open(self):
        self.visit("/submit")
        self.wait_visible(*self.by_testid("input-project-title"))

    def click_next_step1(self):
        self.click(*self.by_testid("wizard-next-1"))

    def get_error_text(self):
        return self.wait_visible(*self.by_testid("submit-error")).text

    def submit_full_project(
        self,
        title: str,
        tagline: str,
        abstract: str,
        repo_url: str,
        sdg_impact: str = "Advances inclusive SDG 4 STEM assessment.",
        tech_stack: str = "React, Node.js, MongoDB, Selenium",
        include_sdg9: bool = True,
    ):
        self.open()
        self.type_text(*self.by_testid("input-project-title"), title)
        self.type_text(*self.by_testid("input-project-tagline"), tagline)
        if include_sdg9:
            self.click(*self.by_testid("checkbox-sdg9"))
        self.type_text(*self.by_testid("input-sdg-impact"), sdg_impact)
        self.click_next_step1()

        self.wait_visible(*self.by_testid("input-project-abstract"))
        self.type_text(*self.by_testid("input-project-abstract"), abstract)
        self.type_text(*self.by_testid("input-project-techstack"), tech_stack)
        self.type_text(*self.by_testid("input-project-repo"), repo_url)
        self.click(*self.by_testid("wizard-next-2"))

        self.wait_visible(*self.by_testid("submit-project-final-btn"))
        self.click(*self.by_testid("submit-project-final-btn"))
        self.wait_visible(*self.by_testid("student-project-row"))
