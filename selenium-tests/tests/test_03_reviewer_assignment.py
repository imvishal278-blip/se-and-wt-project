from pages.admin_page import AdminPage
from pages.login_page import LoginPage


def test_admin_assigns_reviewer_and_inspects_users(driver, base_url, unique_project_title):
    login = LoginPage(driver, base_url)
    login.login_with_credentials("admin", "admin", "admin@123")

    admin = AdminPage(driver, base_url)
    admin.open()

    # Verify Users Directory table in Admin Portal
    users_table = admin.open_users_tab()
    assert "student@kletech.ac.in" in users_table.text
    assert "viewer@kletech.ac.in" in users_table.text
    admin.save_screenshot("03a_admin_users_directory")

    # Assign 'viewer' (Dr. Elena Vance) to the new project
    admin.open_assignments_tab()
    admin.assign_reviewer(unique_project_title, "viewer")

    assert admin.get_project_status(unique_project_title) == "Under Review"
    admin.save_screenshot("03b_admin_reviewer_assigned")
