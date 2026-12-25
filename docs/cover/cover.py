"""Render cover.html, the Devpost thumbnail, to cover.png (2400x1600). Needs playwright and docs/diagrams/node_modules."""

from pathlib import Path

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1200, "height": 800}, device_scale_factor=2)
    page.goto((HERE / "cover.html").as_uri())
    page.evaluate("document.fonts.ready")
    page.screenshot(path=str(HERE / "cover.png"))
    browser.close()
