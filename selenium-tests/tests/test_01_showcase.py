import time
from pages.login_page import LoginPage
from pages.showcase_page import ShowcasePage


def test_landing_gate_registration_and_showcase_filter(driver, base_url):
    login = LoginPage(driver, base_url)
    login.open()
    login.save_screenshot("00_kle_campus_floating_login")

    # 1. Verify New User Registration workflow on the floating card
    stamp = int(time.time())
    login.register_new_user(
        name="KLE New Student",
        username=f"klenew{stamp}",
        email=f"klenew{stamp}@kletech.ac.in",
        password="NewUser@123",
    )
    showcase = ShowcasePage(driver, base_url)
    showcase.open()
    login.logout()

    # 2. Verify Student login with exact credentials (student / student@123)
    login.login_with_credentials("student", "student", "student@123")
    showcase.open()

    titles = showcase.get_visible_project_titles()
    assert any("SignBridge AI" in t for t in titles)
    assert any("RuralLab Mesh" in t for t in titles)

    # Filter by SDG 9 and search for SignBridge
    showcase.filter_sdg("sdg9")
    showcase.search("SignBridge")
    showcase.wait.until(lambda d: len(showcase.get_visible_project_titles()) == 1)
    filtered = showcase.get_visible_project_titles()
    assert len(filtered) == 1
    assert "SignBridge AI" in filtered[0]
    assert showcase.has_qr_badge(filtered[0])

    # Open rubric detail modal and verify Revision History & QR
    modal = showcase.inspect_project_by_title(filtered[0])
    assert "Rubric-Based Peer Evaluations" in modal.text
    assert "Revision History" in modal.text
    showcase.save_screenshot("01_showcase_rubric_modal")
    showcase.close_modal()
