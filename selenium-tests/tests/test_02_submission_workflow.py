from pages.dashboard_page import DashboardPage
from pages.login_page import LoginPage
from pages.submit_page import SubmitPage


def test_student_submission_live_preview_and_creation(driver, base_url, unique_project_title):
    login = LoginPage(driver, base_url)
    login.login_with_credentials("student", "student", "student@123")

    submit = SubmitPage(driver, base_url)
    submit.open()

    # Negative check: empty Step 1 should block advancement
    submit.click_next_step1()
    assert "Please enter a project title" in submit.get_error_text()

    # Positive check: complete all 3 wizard steps + verify live preview updates
    submit.type_text(*submit.by_testid("input-project-title"), unique_project_title)
    assert unique_project_title in submit.wait_visible(*submit.by_testid("preview-title")).text
    submit.save_screenshot("02a_live_preview_submission")

    submit.submit_full_project(
        title=unique_project_title,
        tagline="Adaptive multilingual STEM comprehension platform for inclusive classrooms.",
        abstract=(
            "LearnLens translates complex engineering diagrams and quiz prompts into accessible "
            "multi-modal formats backed by Node.js and MongoDB."
        ),
        repo_url="https://github.com/kle-msscet/learnlens-qa",
    )

    dashboard = DashboardPage(driver, base_url)
    assert dashboard.get_project_status(unique_project_title) == "Submitted"
    assert dashboard.get_project_version(unique_project_title) == "v1"
    dashboard.save_screenshot("02b_student_submission_created")
