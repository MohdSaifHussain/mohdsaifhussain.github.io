"""Check the rendered grid, including the case where it fits but is unreadable."""
from playwright.sync_api import sync_playwright

from browser_audit import PAGES, ROOT, serve


def check(page, base):
    for path in PAGES:
        page.goto(base + path)
        page.evaluate("document.fonts.ready")
        for width in (320, 375, 390, 900):
            page.set_viewport_size({"width": width, "height": 844})
            label = f"{path} at {width}px"
            if page.evaluate("document.documentElement.scrollWidth > innerWidth"):
                raise SystemExit(f"{label}: horizontal page overflow")
            if path not in ("/", "/projects/"):
                continue
            if not page.locator(".record .anchor").count():
                raise SystemExit(f"{label}: no release links to check")
            if page.locator(".record .anchor").evaluate_all(
                "links => links.some(a => a.offsetHeight < 24)"
            ):
                raise SystemExit(f"{label}: release link shorter than 24px")
            if path == "/":
                rows = page.locator(".ledger-row").evaluate_all("""rows => rows.map(row => {
                    const name = row.querySelector('.ledger-name');
                    const dates = row.querySelector('.record');
                    return name.offsetWidth >= row.clientWidth * 0.75 &&
                           dates.offsetWidth === row.clientWidth;
                })""")
                if not rows or not all(rows):
                    raise SystemExit(f"{label}: project text or dates squeezed")
            elif page.locator(".card-foot").evaluate_all(
                "items => items.some(el => el.scrollWidth > el.clientWidth)"
            ):
                raise SystemExit(f"{label}: card footer overflow")
        print(f"{path} OK at 320, 375, 390 and 900px")


if __name__ == "__main__":
    server = serve(ROOT / "_site", 0)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            check(browser.new_page(), f"http://127.0.0.1:{server.server_address[1]}")
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
