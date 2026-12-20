from pages.login_page import LoginPage
from pages.review_page import ReviewPage


def test_reviewer_scores_rubric_and_requests_revisions(driver, base_url, unique_project_title):
    login = LoginPage(driver, base_url)
    login.login_with_credentials("reviewer", "viewer", "veiwer@123")

    review = ReviewPage(driver, base_url)
    review.open()
    review.open_rubric(unique_project_title)

    # Weights: 25, 30, 25, 20. Scores 5, 4, 4, 3 -> 25 + 24 + 20 + 12 = 81/100
    review.set_criterion_score("sdg_impact", 5, "Strong SDG 4 educational impact.")
    review.set_criterion_score("technical_architecture", 4, "Clean Express/MongoDB separation.")
    review.set_criterion_score("usability_accessibility", 4, "Clear layout; add keyboard focus rings.")
    review.set_criterion_score("verification_docs", 3, "Add automated E2E verification notes.")

    assert "81/100" in review.get_live_weighted_score()
    review.save_screenshot("04_rubric_scoring_form")

    review.submit_evaluation(
        overall_feedback="Solid engineering foundation. Please document automated test coverage and keyboard shortcuts.",
        strengths="Modular REST API and clear SDG 4 alignment.",
        improvements="Add Selenium E2E documentation and WCAG keyboard focus indicators.",
        decision="Request Revisions",
    )

    assert review.get_project_status(unique_project_title) == "Revisions Requested"
