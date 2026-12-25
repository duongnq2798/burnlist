"""Take the README's app screenshots, without any GRID data.

    pip install playwright && playwright install chromium
    python docs/screenshots/capture.py            # from the repository root, after `npm run build` in web/

The app runs with no store, as it does for anyone who has not built one, and the series comes from
docs/examples/example-plan.json: made-up teams and drafts typed by hand. So nothing in a picture is GRID data or
derived from it, and nothing in it is a real result. The browser is a fresh one; your own plans are not touched.
"""
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT))
from burnlist.serve import make_server  # noqa: E402

server = make_server(0, ROOT / "web" / "dist", HERE / "no-store.json")
threading.Thread(target=server.serve_forever, daemon=True).start()

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1500, "height": 1000}, device_scale_factor=2)
    page.goto(f"http://127.0.0.1:{server.server_address[1]}")
    page.get_by_text("No GRID store found").wait_for()

    page.get_by_label("Our team").fill("Team Alpha")
    page.get_by_label("Opponent").fill("Team Bravo")
    page.get_by_label("Bo5").check()
    page.screenshot(path=HERE / "series-setup.png", clip={"x": 0, "y": 0, "width": 1500, "height": 640})

    page.locator("input[type=file]").set_input_files(ROOT / "docs" / "examples" / "example-plan.json")
    page.get_by_text("Imported example-plan.json").wait_for()
    page.get_by_role("button", name="Dismiss").click()
    page.screenshot(path=HERE / "plan-board.png")

    # Game 3, by keyboard: eight actions, then a search for a champion picked in game 1.
    page.get_by_role("button", name="Enter game 3 draft").click()
    for name in ("Kalista", "Skarner", "Yone", "K'Sante", "Neeko", "Caitlyn", "Aurora", "Renekton"):
        page.keyboard.type(name)
        page.keyboard.press("Enter")
    page.locator(".burned-list summary").click()
    page.locator("#draft-search").fill("azir")
    page.screenshot(path=HERE / "draft-entry.png")
    browser.close()
server.shutdown()
