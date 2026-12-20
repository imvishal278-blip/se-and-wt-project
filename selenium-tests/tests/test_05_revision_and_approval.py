from pages.dashboard_page import DashboardPage
from pages.login_page import LoginPage
from pages.review_page import ReviewPage
from pages.showcase_page import ShowcasePage


def test_student_revision_and_final_showcase_approval(driver, base_url, unique_project_title):
    login = LoginPage(driver, base_url)

    # 1. Student logs in with student / student@123, sees Revisions Requested, submits v2
    login.login_with_credentials("student", "student", "student@123")
    dashboard = DashboardPage(driver, base_url)
    dashboard.open()
    assert dashboard.get_project_status(unique_project_title) == "Revisions Requested"

    dashboard.submit_revision(
        title=unique_project_title,
        summary="Added Selenium POM test suite and WCAG keyboard focus states",
        changes_made="Implemented full keyboard focus navigation and documented automated QA benchmarks.",
    )
    assert dashboard.get_project_version(unique_project_title) == "v2"
    assert dashboard.get_project_status(unique_project_title) == "Under Review"
    dashboard.save_screenshot("05a_student_revision_v2")

    # 2. Viewer/Reviewer logs in with viewer / veiwer@123, scores 100/100 and approves
    login.logout()
    login.login_with_credentials("reviewer", "viewer", "veiwer@123")
    review = ReviewPage(driver, base_url)
    review.open()
    review.open_rubric(unique_project_title)

    for key in ["sdg_impact", "technical_architecture", "usability_accessibility", "verification_docs"]:
        review.set_criterion_score(key, 5, "Verified in v2 revision.")

    assert "100/100" in review.get_live_weighted_score()
    review.submit_evaluation(
        overall_feedback="All requested revisions verified. Approved for public SDG 4 & 9 showcase.",
        strengths="Comprehensive verification and inclusive design.",
        improvements="None remaining.",
        decision="Approve",
    )
    assert review.get_project_status(unique_project_title) == "Approved"

    # 3. Verify project is now publicly visible in Showcase with 100/100 and QR badge
    showcase = ShowcasePage(driver, base_url)
    showcase.open()
    showcase.search(unique_project_title)
    showcase.wait.until(lambda d: unique_project_title in showcase.get_visible_project_titles())
    titles = showcase.get_visible_project_titles()
    assert unique_project_title in titles
    assert "100/100" in showcase.get_project_score(unique_project_title)
    assert showcase.has_qr_badge(unique_project_title)
    showcase.save_screenshot("05b_approved_in_showcase")
