"""Check widths, original evidence links, and the records in their expanded states."""

from playwright.sync_api import sync_playwright

from browser_audit import PAGES, ROOT, serve


def check_records(container, label):
    links = container.locator(".record .anchor")
    if not links.count():
        raise SystemExit(f"{label}: no release links to check")
    if links.evaluate_all("links => links.some(a => a.offsetHeight < 24)"):
        raise SystemExit(f"{label}: release link shorter than 24px")
    if container.locator(".card-foot, .record").evaluate_all(
        "items => items.some(el => el.scrollWidth > el.clientWidth)"
    ):
        raise SystemExit(f"{label}: card footer or record overflow")


def check(page, base):
    page.set_default_timeout(5500)
    for path in PAGES:
        page.goto(base + path)
        page.evaluate("document.fonts.ready")
        for width in (320, 375, 390, 900, 1280):
            page.set_viewport_size({"width": width, "height": 844})
            label = f"{path} at {width}px"
            if page.evaluate("document.documentElement.scrollWidth > innerWidth"):
                raise SystemExit(f"{label}: horizontal page overflow")
            if path == "/":
                rows = page.locator(".ledger-row")
                if not rows.count():
                    raise SystemExit(f"{label}: missing flagship records")
                for row in rows.all():
                    # Trial clicks scroll to and hit-test the target without leaving the site.
                    link = row.locator(".prooflinks a")
                    link.click(trial=True)
                    row.locator("summary").click()
                    check_records(row, label)
                    if width <= 900 and not row.evaluate("""row => {
                        const name = row.querySelector('.ledger-name');
                        const dates = row.querySelector('.record');
                        return name.offsetWidth >= row.clientWidth * 0.75 &&
                               dates.offsetWidth === row.clientWidth;
                    }"""):
                        raise SystemExit(f"{label}: project text or dates squeezed")
                    row.locator(".record .anchor").click(trial=True)
                    link.click(trial=True)
                    row.locator("summary").click()
            elif path == "/projects/":
                entries = page.locator("[data-record]")
                if not entries.count():
                    raise SystemExit(f"{label}: no entries")
                for entry in entries.all():
                    entry.click()
                    panel = page.locator("dialog[open] [data-sheet]:visible")
                    if panel.get_attribute("data-sheet") != entry.get_attribute(
                        "data-record"
                    ):
                        raise SystemExit(f"{label}: incorrect record opened")
                    check_records(panel, label)
                    if panel.evaluate("p => p.scrollWidth > p.clientWidth"):
                        raise SystemExit(f"{label}: project overflow")
                    page.keyboard.press("Escape")
                    page.locator("dialog").wait_for(state="hidden")
        page.locator(".read").click()
        page.locator("body.reading").wait_for()
        if path == "/audit/":
            if page.locator(".ending:visible").count():
                raise SystemExit("Audit ending revealed too soon")
            page.locator("#restore").click()
            if page.locator(".ending:visible").count() != 2:
                raise SystemExit("Audit ending unavailable")
        page.locator(".reader-close").click()
        page.locator("body:not(.reading)").wait_for()
        print(f"{path} OK at 320, 375, 390, 900 and 1280px")


if __name__ == "__main__":
    server = serve(ROOT / "_site", 0)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            check(
                browser.new_page(reduced_motion="reduce"),
                f"http://127.0.0.1:{server.server_address[1]}",
            )
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
