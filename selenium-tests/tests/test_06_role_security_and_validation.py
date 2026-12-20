from pages.admin_page import AdminPage
from pages.login_page import LoginPage


def test_student_cannot_access_admin_portal(driver, base_url):
    login = LoginPage(driver, base_url)
    login.login_with_credentials("student", "student", "student@123")

    admin = AdminPage(driver, base_url)
    admin.open()
    assert admin.is_forbidden_visible()
    admin.save_screenshot("06_rbac_guard_verified")
