from pathlib import Path
from selenium.common.exceptions import ElementClickInterceptedException, StaleElementReferenceException
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait


class BasePage:
    """Shared Selenium WebDriverWait utilities and screenshot helpers."""

    def __init__(self, driver, base_url: str, timeout: int = 12):
        self.driver = driver
        self.base_url = base_url.rstrip("/")
        self.wait = WebDriverWait(driver, timeout)

    def visit(self, path: str = "/"):
        self.driver.get(f"{self.base_url}{path}")

    def wait_visible(self, by: By, locator: str):
        return self.wait.until(EC.visibility_of_element_located((by, locator)))

    def wait_all_visible(self, by: By, locator: str):
        return self.wait.until(EC.visibility_of_all_elements_located((by, locator)))

    def wait_clickable(self, by: By, locator: str):
        return self.wait.until(EC.element_to_be_clickable((by, locator)))

    def _scroll_center(self, element):
        self.driver.execute_script(
            "arguments[0].scrollIntoView({block: 'center', inline: 'nearest'});", element
        )

    def click(self, by: By, locator: str):
        el = self.wait_clickable(by, locator)
        self.click_element(el)
        return el

    def click_element(self, element):
        self._scroll_center(element)
        self.driver.execute_script("arguments[0].click();", element)

    def _set_react_value(self, element, text: str):
        self.driver.execute_script(
            """
            const el = arguments[0];
            const val = arguments[1];
            const proto = el.tagName === 'TEXTAREA'
                ? window.HTMLTextAreaElement.prototype
                : window.HTMLInputElement.prototype;
            const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
            setter.call(el, val);
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
            """,
            element,
            text,
        )

    def type_text(self, by: By, locator: str, text: str, clear_first: bool = True):
        el = self.wait_visible(by, locator)
        self._scroll_center(el)
        try:
            el.click()
        except ElementClickInterceptedException:
            self.driver.execute_script("arguments[0].focus();", el)

        if clear_first:
            el.clear()
            if el.get_attribute("value"):
                el.send_keys(Keys.CONTROL + "a", Keys.BACKSPACE)

        el.send_keys(text)

        # Fallback if headless Chrome drops keystrokes on controlled React inputs
        try:
            if el.get_attribute("value") != text:
                self._set_react_value(el, text)
        except StaleElementReferenceException:
            pass
        return el

    def by_testid(self, testid: str):
        return (By.CSS_SELECTOR, f'[data-testid="{testid}"]')

    def save_screenshot(self, name: str):
        shots_dir = Path(__file__).resolve().parent.parent / "reports" / "screenshots"
        shots_dir.mkdir(parents=True, exist_ok=True)
        path = shots_dir / f"{name}.png"
        self.driver.save_screenshot(str(path))
        return path
