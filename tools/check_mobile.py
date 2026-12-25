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
                    if panel.locator(".diagram").count():
                        flow = panel.locator(".flow")
                        chooser = panel.locator(".flow-nav select")
                        start = chooser.input_value()
                        linked = flow.locator(".flow-link").first
                        target = linked.get_attribute("data-target")
                        linked.click()
                        if chooser.input_value() != target:
                            raise SystemExit(f"{label}: wrong component selected")
                        panel.locator('[data-flow="back"]').click()
                        if chooser.input_value() != start:
                            raise SystemExit(f"{label}: lost the previous component")
                        panel.locator('[data-viewer="map"]').click()
                        if panel.locator(".diagram .selected[data-part]").get_attribute("data-part") != start:
                            raise SystemExit(f"{label}: map selection drift")
                        panel.locator('[data-zoom="in"]').click()
                        panel.locator('[data-zoom="reset"]').click()
                        panel.locator('[data-viewer="trace"]').click()
                    if panel.evaluate("p => p.scrollWidth > p.clientWidth"):
                        raise SystemExit(f"{label}: project overflow")
                    page.keyboard.press("Escape")
                    page.locator("dialog").wait_for(state="hidden")
            if path != "/audit/":
                if page.locator(".reader-view, .read, .advance, #engraving").count():
                    raise SystemExit(f"{label}: poetry outside Audit")
                continue
            page.locator(".read").click()
            page.locator("body.browsing").wait_for()
            links = page.locator(".shelf-links a")
            if links.count() != 2:
                raise SystemExit(f"{label}: wrong collection size")
            for link in links.all():
                link.click()
                reader = page.locator(".poetry:visible")
                reader.wait_for()
                if reader.locator(".lines:visible").count() != 1:
                    raise SystemExit(f"{label}: unexpected opening stanza")
                reader.locator(".advance").click()
                for kind in ("meaning", "summary"):
                    reader.locator(f'.note-actions a[href$="-{kind}"]').click()
                    notes = page.locator(".poem-note:visible")
                    notes.wait_for()
                    if page.evaluate("document.documentElement.scrollWidth > innerWidth"):
                        raise SystemExit(f"{label}: reading notes overflow")
                    notes.locator(".reader-bar .back-poem").click()
                    reader.wait_for()
                    if reader.locator(".lines:visible").count() != 2:
                        raise SystemExit(f"{label}: reading position lost")
                for visible in range(2, reader.locator(".lines").count()):
                    reader.locator(".advance").click()
                    if reader.locator(".lines:visible").count() != visible + 1:
                        raise SystemExit(f"{label}: incorrect stanza count")
                if page.evaluate("document.documentElement.scrollWidth > innerWidth"):
                    raise SystemExit(f"{label}: poem overflow")
                reader.locator(".restart").click()
                reader.locator(".reader-bar a").click()
                page.locator("body.browsing").wait_for()
            page.keyboard.press("Escape")
            page.locator("body:not(.reading)").wait_for()
            if not page.locator(".read").evaluate("a => a === document.activeElement"):
                raise SystemExit(f"{label}: lost reader focus")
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
