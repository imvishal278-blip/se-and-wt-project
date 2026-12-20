import os
import sys
import time
from pathlib import Path

import pytest
from selenium import webdriver
from selenium.webdriver.chrome.options import Options as ChromeOptions
from selenium.webdriver.edge.options import Options as EdgeOptions

# Ensure `pages` package imports cleanly regardless of working directory
TESTS_ROOT = Path(__file__).resolve().parent
if str(TESTS_ROOT) not in sys.path:
    sys.path.insert(0, str(TESTS_ROOT))


def pytest_addoption(parser):
    parser.addoption(
        "--browser",
        action="store",
        default="chrome",
        choices=["chrome", "edge"],
        help="Browser to execute Selenium tests against (chrome or edge).",
    )
    parser.addoption(
        "--headed",
        action="store_true",
        default=False,
        help="Run browser with visible UI window instead of headless mode.",
    )
    parser.addoption(
        "--base-url",
        action="store",
        default=os.environ.get("PORTAL_BASE_URL", "http://localhost:5175"),
        help="Frontend URL of the Student Project Portal.",
    )


@pytest.fixture(scope="session")
def base_url(request):
    return request.config.getoption("--base-url")


@pytest.fixture(scope="session")
def unique_project_title():
    stamp = int(time.time())
    return f"LearnLens QA-{stamp}"


@pytest.fixture(scope="function")
def driver(request):
    browser = request.config.getoption("--browser")
    headed = request.config.getoption("--headed")

    if browser == "edge":
        options = EdgeOptions()
        if not headed:
            options.add_argument("--headless=new")
        options.add_argument("--window-size=1440,960")
        options.add_argument("--disable-gpu")
        drv = webdriver.Edge(options=options)
    else:
        options = ChromeOptions()
        if not headed:
            options.add_argument("--headless=new")
        options.add_argument("--window-size=1440,960")
        options.add_argument("--disable-gpu")
        options.add_argument("--no-sandbox")
        drv = webdriver.Chrome(options=options)

    drv.implicitly_wait(2)
    yield drv

    # Automatic screenshot capture on failure for debugging
    rep_call = getattr(request.node, "rep_call", None)
    if rep_call and rep_call.failed:
        shots_dir = TESTS_ROOT / "reports" / "screenshots"
        shots_dir.mkdir(parents=True, exist_ok=True)
        safe_name = request.node.name.replace("/", "_")
        drv.save_screenshot(str(shots_dir / f"FAIL_{safe_name}.png"))

    drv.quit()


@pytest.hookimpl(tryfirst=True, hookwrapper=True)
def pytest_runtest_makereport(item, call):
    outcome = yield
    rep = outcome.get_result()
    setattr(item, f"rep_{rep.when}", rep)
