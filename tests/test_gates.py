"""The site's own suite.  P3.1 / D9 (added deliverable, director-approved).

POLICY, approved 2026-08-06: one test per GATE BEHAVIOUR — each reason code's
negative control plus its positive control — never one test per assertion.
Splitting assertions to inflate a count would be exactly the overclaiming C-27
forbids, on the site whose whole purpose is demonstrating that we don't.

So the number this file reports is a number about coverage of behaviours, and
it publishes on /audit only alongside a statement of what it covers.

Every gate appears TWICE by design:
  - a negative control: input it MUST refuse, with the right reason code;
  - a positive control: real input it MUST accept.
A gate that refuses everything passes every negative control ever written.
"""

from __future__ import annotations

import json
import pathlib
import re
import sys

import pytest

import build
import subset_fonts

ROOT = pathlib.Path(__file__).resolve().parent.parent


@pytest.fixture(scope="session")
def site() -> pathlib.Path:
    """Build once for the whole session; return _site."""
    assert build.build() == 0, "the real build must succeed"
    return build.OUT


def reasons(found: list[tuple[str, str]]) -> list[str]:
    return [r for r, _ in found]


# ----------------------------------------------------- negative controls ---

def test_color_literal_hex_refused():
    assert "COLOR_LITERAL" in reasons(build.gate_color_literal("a{color:#ff0000}", "x"))


def test_color_literal_rgba_refused():
    assert "COLOR_LITERAL" in reasons(build.gate_color_literal("a{color:rgba(1,2,3,.4)}", "x"))


def test_unknown_token_refused():
    found = build.gate_unknown_token("a{color:var(--nope)}", {"--bg"}, "x")
    assert "TOKEN_UNKNOWN" in reasons(found)


def test_inline_style_refused():
    assert "INLINE_STYLE" in reasons(build.gate_inline('<p style="color:red">x</p>', "x"))


def test_inline_script_refused():
    assert "INLINE_SCRIPT" in reasons(build.gate_inline("<script>alert(1)</script>", "x"))


def test_mark_drift_viewbox_refused():
    html = ('<svg class="mark" viewBox="0 0 12 12"></svg>'
            '<svg class="mark" viewBox="0 0 16 16"></svg>')
    assert "MARK_DRIFT" in reasons(build.gate_mark_drift(html, "x"))


def test_mark_drift_stroke_refused():
    html = ('<svg class="mark"><path stroke-width="1.7"/></svg>'
            '<svg class="mark"><path stroke-width="2.4"/></svg>')
    assert "MARK_DRIFT" in reasons(build.gate_mark_drift_paths(html, "x"))


def test_mark_source_second_definition_refused():
    """D-14's added condition: exactly one place may emit a mark."""
    two = '<svg class="mark"></svg><svg class="mark"></svg>'
    assert "MARK_SOURCE" in reasons(build.gate_mark_source(two, {}))


def test_mark_source_rogue_template_refused():
    found = build.gate_mark_source('<svg class="mark"></svg>',
                                   {"rogue.j2": '<svg class="mark mark--check"></svg>'})
    assert "MARK_SOURCE" in reasons(found)


def test_anchor_missing_refused():
    """Contract 3.3 — a figure with no version anchor or no evidence link is a
    claim without a source, which is what defect D-02 was about."""
    snap = {"repos": {"known": {"anchor": "v1", "anchor_url": "https://x/1"}}}

    no_link = [{"id": "p", "links": {}}]
    assert "STAT_UNANCHORED" in reasons(build.gate_anchors(no_link, snap))

    not_in_snapshot = [{"id": "p", "links": {"repo": "https://github.com/o/unknown"}}]
    assert "STAT_UNANCHORED" in reasons(build.gate_anchors(not_in_snapshot, snap))

    half = {"repos": {"known": {"anchor": "v1", "anchor_url": ""}}}
    has_repo = [{"id": "p", "links": {"repo": "https://github.com/o/known"}}]
    assert "STAT_UNANCHORED" in reasons(build.gate_anchors(has_repo, half)), (
        "an anchor without an evidence link must still refuse")


def test_asset_missing_refused():
    found = build.gate_assets([(ROOT / "no-such-dir", ROOT / "out")])
    assert "ASSET_MISSING" in reasons(found)


def test_data_missing_refused(tmp_path):
    with pytest.raises(build.BuildRefused) as e:
        build.load_data(tmp_path)
    assert e.value.reason == "DATA_MISSING"


def test_data_malformed_refused(tmp_path):
    for name in build.DATA_FILES:
        (tmp_path / f"{name}.json").write_text("{}", encoding="utf-8")
    (tmp_path / "profile.json").write_text("{not json", encoding="utf-8")
    with pytest.raises(build.BuildRefused) as e:
        build.load_data(tmp_path)
    assert e.value.reason == "DATA_MALFORMED"


def test_template_missing_refused():
    from jinja2 import Environment, FileSystemLoader
    env = Environment(loader=FileSystemLoader(str(build.TPL)))
    with pytest.raises(build.BuildRefused) as e:
        build.get_template_or_refuse(env, "no-such-template.j2")
    assert e.value.reason == "TEMPLATE_MISSING"


def _complete_synthetic_cmaps() -> dict[str, set[int]]:
    """A cmap set that satisfies every requirement — built, not loaded."""
    return {stem: set(subset_fonts.REQUIRED[family])
            for stem, (_rel, family, *_r) in subset_fonts.FACES.items()}


def test_font_coverage_gate_detects_missing_glyph():
    """Negative control driven by a SYNTHETIC poisoned cmap.

    Defect D-18: this used to assert `0x2717 not in <a real font>`, which tests
    a property of the fixture rather than the gate, depends on gitignored files,
    and would fail for the wrong reason if that glyph were ever added. Removing
    one required codepoint from a synthetic complete set proves the gate finds
    exactly that gap — identically on any machine, with no files and no network.
    """
    cmaps = _complete_synthetic_cmaps()
    assert subset_fonts.find_gaps(cmaps) == [], "synthetic complete set must be clean"

    cmaps["IBMPlexMono-Regular"].discard(0x2713)
    assert subset_fonts.find_gaps(cmaps) == [("IBMPlexMono-Regular", 0x2713)]


# ----------------------------------------------------- positive controls ---

def test_real_site_css_has_no_colour_literal():
    css = (ROOT / "static/css/site.css").read_text(encoding="utf-8")
    assert build.gate_color_literal(css, "site.css") == []


def test_real_macros_has_no_colour_literal():
    src = (ROOT / "templates/_macros.html.j2").read_text(encoding="utf-8")
    assert build.gate_color_literal(src, "_macros") == []


def test_real_css_tokens_all_defined():
    tokens = (ROOT / "static/css/tokens.css").read_text(encoding="utf-8")
    site = (ROOT / "static/css/site.css").read_text(encoding="utf-8")
    defined = {m.group(1) for m in build.VAR_DEF.finditer(tokens)}
    assert build.gate_unknown_token(site, defined, "site.css") == []
    assert build.gate_unknown_token(tokens, defined, "tokens.css") == []


def test_real_marks_resolve_from_single_source():
    macros = (ROOT / "templates/_macros.html.j2").read_text(encoding="utf-8")
    others = {p.name: p.read_text(encoding="utf-8")
              for p in sorted(build.TPL.glob("*.j2")) if p.name != "_macros.html.j2"}
    assert build.gate_mark_source(macros, others) == []


def test_html_entity_is_not_a_colour_literal():
    """Regression for D-19: `&#8599;` (the ↗ entity) has the exact shape of a
    4-digit hex colour, and the gate false-refused valid markup. A gate that
    refuses valid input is as broken as one that accepts invalid input."""
    assert build.gate_color_literal("<a>&#8599; &#183; &#8212;</a>", "x") == []
    assert "COLOR_LITERAL" in reasons(build.gate_color_literal("a{color:#8599}", "x")), (
        "the real 4-digit hex form must still refuse")


def test_real_projects_all_anchored():
    data = build.load_data()
    snapshot = build.load_snapshot()
    assert build.gate_anchors(data["projects"]["projects"], snapshot) == []


def test_real_asset_trees_present():
    assert build.gate_assets(build.asset_sources()) == []


def test_real_data_loads():
    assert set(build.load_data()) == set(build.DATA_FILES)


def test_shipped_fonts_carry_every_required_glyph():
    """Every codepoint the design uses is present in the SHIPPED subset of the
    face that needs it.

    This is the test that matters: it asserts a property of the artifact the
    browser downloads, so a subsetting bug that dropped a glyph fails here.
    The previous version read the upstream TTFs and would have passed (D-18)."""
    _cmaps, gaps = subset_fonts.shipped_coverage()
    assert gaps == [], f"missing glyphs: {[(s, hex(c)) for s, c in gaps]}"


# ------------------------------------------- properties of the real output --

def test_build_is_deterministic(site):
    first = build.tree_hash()
    assert build.build() == 0
    assert build.tree_hash() == first


def test_output_has_no_inline_style_or_script(site):
    for page in sorted(site.rglob("*.html")):
        html = page.read_text(encoding="utf-8")
        assert build.gate_inline(html, page.name) == []


def test_counts_render_from_data_not_literals(site):
    """Regression for D-15: Jinja binds | looser than %, so
    `'%02d' % projects | length` silently formats the LIST and takes the
    string's length. This asserts the rendered number equals the real one."""
    data = json.loads((ROOT / "data/projects.json").read_text(encoding="utf-8"))
    flagship = [p for p in data["projects"] if p.get("flagship")]
    home = (site / "index.html").read_text(encoding="utf-8")
    assert f"ENTRIES {len(flagship):02d}" in home

    listing = (site / "projects/index.html").read_text(encoding="utf-8")
    n_projects = len([p for p in data["projects"] if not p.get("case_study")])
    n_cases = len([p for p in data["projects"] if p.get("case_study")])
    assert f"{n_projects:02d} ENTRIES" in listing
    assert f"{n_cases:02d} ENTRIES" in listing   # P5.8, the case-studies section


def test_no_third_party_resources_load(site):
    """C-04 and C-19 as a passing test: **zero third-party resources load**.

    This checks only things the browser FETCHES. An outbound <a href> is
    navigation, not a loaded resource, and is governed separately by C-20;
    conflating the two made one test answer two different conditions and
    produced a false failure on the owner's own Pages origin (defect D-20).

    Defect D-27: <link rel="canonical"> is metadata and MUST be absolute — the
    browser fetches nothing. Checking every <link href> flagged it, the same
    mistake as D-20 in a new place. "Resource" is therefore defined by what the
    browser actually FETCHES, enumerated by rel, not by attribute name.

    The day a real third-party resource appears, this fails and forces the
    claim to be rewritten rather than quietly outliving its truth (rule 8).
    """
    FETCHING_RELS = {"stylesheet", "preload", "prefetch", "preconnect",
                     "dns-prefetch", "icon", "apple-touch-icon", "manifest",
                     "modulepreload"}
    src_re = re.compile(r'<(?:script|img|source|iframe|embed)\b[^>]*\ssrc="([^"]+)"', re.I)
    link_re = re.compile(r"<link\b([^>]*)>", re.I)

    for page in sorted(site.rglob("*.html")):
        html = page.read_text(encoding="utf-8")
        for m in src_re.finditer(html):
            assert not re.match(r"https?://|//", m.group(1)), (
                f"{page.name}: third-party resource {m.group(1)}")
        for m in link_re.finditer(html):
            attrs = m.group(1)
            rels = set((re.search(r'\brel="([^"]+)"', attrs, re.I) or
                        re.match("", "")).group(1).lower().split()) \
                if re.search(r'\brel="', attrs, re.I) else set()
            if not (rels & FETCHING_RELS):
                continue                     # canonical, alternate: metadata
            href = re.search(r'\bhref="([^"]+)"', attrs, re.I)
            assert href and not re.match(r"https?://|//", href.group(1)), (
                f"{page.name}: third-party resource {href.group(1) if href else attrs}")


def test_outbound_links_are_allowlisted(site):
    """C-20 / charter §2: outbound navigation goes only where the charter says.

    mohdsaifhussain.github.io is the site's OWN origin — other repos' Pages
    sites live there — so it is not third-party. Listed explicitly rather than
    waved through, so adding a new destination is a deliberate act.
    """
    allowed = re.compile(
        r"https://(www\.linkedin\.com|github\.com|ghcr\.io|mohdsaifhussain\.github\.io)/")
    for page in sorted(site.rglob("*.html")):
        html = page.read_text(encoding="utf-8")
        for m in re.finditer(r'<a\b[^>]*\shref="(https?://[^"]+)"', html):
            assert allowed.match(m.group(1)), f"{page.name}: unlisted {m.group(1)}"


def test_some_page_carries_both_marks(site):
    """Obligation O-9 as a passing test.

    MARK_DRIFT can only fire where both marks appear together; on a page with
    one mark it is a decoration. At the P3.2 review stop that page was Projects
    (17 ✓ / 2 ✗). The owner then supplied TS-Sentry's metrics, which correctly
    removed the last ✗ from Projects, and coverage migrated to /audit, where
    the A4 limitations table carries the crosses.

    That migration is fine — but it must never silently become zero. This
    asserts some page still exercises the gate for real.
    """
    dual = []
    for page in sorted(site.rglob("*.html")):
        html = page.read_text(encoding="utf-8")
        svgs = re.findall(r'<svg[^>]*class="mark[^"]*"[^>]*>', html)
        if any("mark--check" in s for s in svgs) and any("mark--cross" in s for s in svgs):
            dual.append(page.name)
    assert dual, "no page carries both marks — MARK_DRIFT is unexercised on real output"


def test_verified_entries_render_a_check(site):
    """C-27 positive direction: every entry that HAS metrics shows the mark.

    Non-vacuous by construction — it asserts something for all five projects.
    """
    data = json.loads((ROOT / "data/projects.json").read_text(encoding="utf-8"))
    html = (site / "projects/index.html").read_text(encoding="utf-8")
    cards = html.split('<article class="card">')[1:]
    assert len(cards) == len(data["projects"]), "card count must match the data"

    checked = 0
    for card, p in zip(cards, data["projects"]):
        if p.get("verified_metrics"):
            assert "mark--check" in card, f"{p['name']} has metrics but renders no check"
            checked += 1
    assert checked, "no project has metrics; this assertion would be vacuous"


def test_pending_entries_never_render_a_check(site):
    """C-27 negative direction: a ✓ must never sit on an entry whose metrics
    are pending. Defect D-25 was this failure in the Experience receipts.

    Defect D-32: the earlier version of this test looped over pending entries
    and, once the owner supplied TS-Sentry's metrics, that list became empty —
    so the loop body never ran and the test PASSED BY ASSERTING NOTHING. A test
    guarding against overclaiming that silently stopped guarding is the same
    failure as D-18.

    It now skips loudly when there is nothing to check, so the absence of
    coverage is visible in the test output instead of masquerading as a pass.
    """
    data = json.loads((ROOT / "data/projects.json").read_text(encoding="utf-8"))
    pending = [p for p in data["projects"] if p.get("metrics_pending")]
    if not pending:
        pytest.skip("no entry currently has pending metrics — nothing to verify, "
                    "and this is reported rather than passed silently (D-32)")

    html = (site / "projects/index.html").read_text(encoding="utf-8")
    cards = html.split('<article class="card">')[1:]
    for card, p in zip(cards, data["projects"]):
        if p.get("metrics_pending"):
            assert "mark--check" not in card, (
                f"{p['name']} has pending metrics but renders a verification check")
            assert "mark--cross" in card, f"{p['name']} is pending but shows no cross"


def test_metrics_basis_agrees_with_entries():
    """STEP-05 §6, as a passing test (doctrine rule 8).

    A basis sentence describing something nobody uses, or omitting one that is
    in use, is the D-37 failure: a published statement outliving its own truth.

    UPGRADED 2026-08-10, when the D-02 path landed and this guard stopped being
    able to answer the question from a hardcoded id list. Each entry now DECLARES
    its basis, and the guard checks the sentence against those declarations in
    both directions. The old form asked "is any entry not ts-sentry", which would
    have gone on reporting resume-baselines forever however many entries were
    upgraded to CI-measured — a guard that had quietly stopped being able to
    change its answer.
    """
    data = json.loads((ROOT / "data/projects.json").read_text(encoding="utf-8"))
    basis = data["_metrics_basis"]

    allowed = {"ci-measured", "owner-measured", "resume-baseline", "repo-stated"}
    declared = {p["id"]: p.get("metrics_basis") for p in data["projects"]}
    unknown = {k: v for k, v in declared.items() if v not in allowed}
    assert not unknown, f"entries declare a basis outside {sorted(allowed)}: {unknown}"

    for label, phrase in (("resume-baseline", "resume-stated baselines"),
                          ("ci-measured", "ci-measured"),
                          # Fourth basis, admitted by owner's ruling 2026-08-22
                          # (DECISIONS, content update CU-1). First use: switchyard.
                          ("repo-stated", "repo-stated")):
        in_use = any(v == label for v in declared.values())
        # Case-insensitive: the sentence uses small caps for its section
        # headings, and a guard that turned on letter case would be checking
        # typography rather than meaning.
        mentioned = phrase.lower() in basis.lower()
        assert mentioned == in_use, (
            f"_metrics_basis and the entries disagree about '{label}': "
            f"sentence says {mentioned}, entries say {in_use}. A basis sentence "
            f"describing something nobody uses, or omitting one in use, is the "
            f"D-37 failure — a published statement outliving its own truth.")


def test_animation_list_matches_shipped(site):
    """C-12: the declared list and what ships agree, in both directions."""
    import subprocess
    r = subprocess.run([sys.executable, "tools/check_animations.py"],
                       cwd=ROOT, capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr


def test_flagship_evidence_has_no_overlay_and_each_record_has_a_link(site):
    """The disclosure replaces the old hover layer. check_mobile also clicks
    through each disclosure and checks hit targets in the actual browser."""
    html = (site / "index.html").read_text(encoding="utf-8")
    rows = re.findall(r'<article class="proof ledger-row".*?</article>', html, re.S)
    projects = build.load_data()["projects"]["projects"]
    assert len(rows) == sum(bool(p.get("flagship")) for p in projects) > 0
    assert 'class="evidence"' not in html
    for row in rows:
        links, panel = row.split('<details class="proofmore">')
        assert '<div class="prooflinks"><a ' in links
        assert '<summary>Evidence &amp; sources' in panel
        assert '<dl class="record">' in panel and '<a class="anchor"' in panel
        assert 'aria-hidden="true"' not in re.search(r'<summary[^>]*>', panel).group()


def test_exact_project_wording_in_both_viewers(site):
    """Every project and case study uses the same original description and method."""
    import html as entities
    entries = build.load_data()["projects"]["projects"]
    for path in ("index.html", "projects/index.html"):
        text = (site / path).read_text(encoding="utf-8")
        cards = re.findall(r'<article class="card">(.*?)</article>', text, re.S)
        assert len(cards) == len(entries) > 0
        def field(card, tag, cls):
            match = re.search(rf'<{tag} class="{cls}">(.*?)</{tag}>', card, re.S)
            return entities.unescape(match.group(1))
        lookup = {field(card, "h2", "display-md"): card for card in cards}
        for entry in entries:
            card = lookup[entry["name"]]
            assert field(card, "p", "quote") == entry["problem"]
            assert field(card, "p", "mono-body") == entry["method"]


def test_five_sculptures_and_collection_only_on_poetry(site):
    from html import unescape

    poems = build.load_data()["poems"]
    assert [len(work["stanzas"]) for work in poems] == [9, 7]
    for _, path, key, _, _, _ in build.PAGES:
        chapter = "home" if key == "index" else key
        doc = (site / path).read_text(encoding="utf-8")
        assert "Yet I Did" not in doc
        assert not re.search(r'id="(?:manuscript|appreciate|comment-open|share-open)"', doc)
        assert 'data-nav="poetry"' in doc
        if key == "poetry":
            assert 'id="sculpture"' not in doc and 'sculpture.js' not in doc
            assert 'class="riverside"' in doc
            assert doc.count('class="miniature ') == len(poems)
            assert 'class="miniature cherry-walk"' in doc
            assert 'class="breeze-toggle"' in doc
            assert 'class="miniature bridge"' not in doc
            for scene in ("river", "pavilion", "kyoto", "terrace", "school", "friends", "celebration"):
                for light in ("day", "midnight"):
                    plate = f"assets/img/{scene}-{light}.webp"
                    assert (site / plate).is_file()
                    assert plate in (site / "css/site.css").read_text(encoding="utf-8")
            assert 'href="#poems"' in doc and 'id="library-title"' in doc
            assert doc.count('class="poetry reader-view"') == len(poems)
            for work in poems:
                slug = work["id"]
                poem = doc.split(f'id="{slug}"', 1)[1].split('</section>', 1)[0]
                assert f'lang="{work["lang"]}" dir="{work["dir"]}"' in poem
                lines = re.findall(r'<div class="lines" tabindex="-1"><p>(.*?)</p>', poem, re.S)
                assert [unescape(item) for item in lines] == work["stanzas"]
                for kind in ("meaning", "summary"):
                    assert f'href="#{slug}-{kind}"' in poem
                    note = doc.split(f'id="{slug}-{kind}"', 1)[1].split('</section>', 1)[0]
                    assert f'href="#{slug}"' in note
                    if kind == "summary":
                        assert work["introduction"] in unescape(note)
                        assert unescape(note).index(work["introduction"]) < unescape(note).index(work["summary"])
                        assert work["summary"] in unescape(note)
                    else:
                        assert work["introduction"] not in unescape(note)
                        assert note.count('<details class="stage"') == len(work["stages"]) == 4
                        for stage in work["stages"]:
                            chunks = [stage[k] for k in ("heading", "note", "excerpt", "explanation")]
                            assert all(chunk in unescape(note) for chunk in chunks + stage.get("words", []))
                assert work["rights"] in poem and work["byline"] in poem
        else:
            assert 'class="poetry reader-view"' not in doc and 'id="library-title"' not in doc
            if key == "audit":
                for work in poems:
                    for suffix in ("", "-summary", "-meaning"):
                        fragment = work["id"] + suffix
                        assert f'id="{fragment}" href="/poetry/#{fragment}"' in doc
            assert all(work["title"] not in doc for work in poems)
        assert build.COLOPHON in doc
        if key != "poetry":
            assert f'data-art="{chapter}"' in doc and 'id="sculpture"' in doc
        assert doc.count('aria-current="page"') == 1
        assert doc.count('aria-current="step"') == int(key != "poetry")


def test_roman_urdu_consistent_in_reader_and_four_stages(site):
    """The text, quoted stanzas, keyword labels and explanations agree."""
    from html import unescape

    data = build.load_data()
    guide = data["roman"]["shour"]
    raw = json.loads((ROOT / "data/poems.json").read_text(encoding="utf-8"))[0]
    work = data["poems"][0]
    assert work["stanzas"] == raw["stanzas"]
    assert work["summary"] == raw["summary"]
    page = unescape((site / "poetry/index.html").read_text(encoding="utf-8"))
    assert re.findall(r'<div class="roman-line"[^>]*>(.*?)</div>', page, re.S) == guide["stanzas"]
    assert guide["title"] in page
    for source, stage, refs in zip(raw["stages"], work["stages"], guide["stages"], strict=True):
        text = "\n\n".join(guide["stanzas"][n - 1] for n in refs["stanzas"])
        assert stage["excerpt"] == '"' + text + '"'
        assert stage["note"] == source["note"]
        assert [w.partition(" — ")[2] for w in stage["words"]] == [
            w.partition(" — ")[2] for w in source["words"]
        ]
        for term in refs["keywords"]:
            assert term in text and term + " — " in page
        for old in guide["inline"]:
            assert not re.search(r"\b" + re.escape(old) + r"\b", stage["explanation"])

    guide["stages"][0]["keywords"][0] = "inconsistent spelling"
    with pytest.raises(build.BuildRefused, match="ROMAN_WORD"):
        build.apply_roman_reading(raw, guide)


def test_nastaliq_supports_all_urdu_characters():
    from fontTools.ttLib import TTFont

    work = build.load_data()["poems"][0]
    chars = set(work["urdu"] + "".join(work["stanzas"]))
    with TTFont(ROOT / "assets/fonts/NotoNastaliqUrdu-Regular.woff2") as font:
        assert {ord(c) for c in chars if not c.isspace()} <= font.getBestCmap().keys()
        assert {"GPOS", "GSUB"} <= set(font.keys())


def test_csp_present_and_strict(site):
    """C-18. The policy must be on every page, and must not weaken itself."""
    for page in sorted(site.rglob("*.html")):
        html = page.read_text(encoding="utf-8")
        m = re.search(r'http-equiv="Content-Security-Policy" content="([^"]+)"', html)
        assert m, f"{page.name}: no CSP meta"
        policy = m.group(1)
        for weakener in ("unsafe-inline", "unsafe-eval", "unsafe-hashes", "*"):
            assert weakener not in policy, f"{page.name}: CSP contains {weakener}"
        assert "&#" not in policy, (
            f"{page.name}: CSP contains an HTML entity — it must render literally, "
            "because meta CSP has no report-only mode to catch a mis-parse")
        for directive in ("default-src", "script-src", "style-src", "object-src", "base-uri"):
            assert directive in policy, f"{page.name}: CSP missing {directive}"


def test_csp_omits_directives_meta_ignores(site):
    """CSP Level 3 §3.3: report-uri, frame-ancestors and sandbox are IGNORED
    when delivered by meta. Writing one would look like protection while
    providing none, so their ABSENCE from the policy is the honest state and is
    asserted rather than left to drift back in."""
    html = (site / "index.html").read_text(encoding="utf-8")
    policy = re.search(r'http-equiv="Content-Security-Policy" content="([^"]+)"', html).group(1)
    for ignored in ("frame-ancestors", "report-uri", "sandbox"):
        assert ignored not in policy, (
            f"CSP declares {ignored}, which meta delivery ignores — "
            "declared protection that does not exist")


def test_contrast_recomputed_meets_aa():
    """C-09. Ratios come from tokens.css by the WCAG formula, never from the
    handoff's table — see STEP-02-HANDOFF Erratum 1, where every stated figure
    turned out to have been computed against a lighter background."""
    import subprocess
    r = subprocess.run([sys.executable, "tools/check_contrast.py"],
                       cwd=ROOT, capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr


def test_declared_limitations_reach_the_published_page(site):
    """Charter §8, as a passing test: a limitation declared in audit-spec.json
    must actually appear on /audit.

    A limit that exists only in a data file is a limit nobody is told about.
    This is what stops the screen-reader partial (A4.9) — or any future
    declaration — from being recorded internally and quietly not published.
    """
    spec = json.loads((ROOT / "data/audit-spec.json").read_text(encoding="utf-8"))
    html = (site / "audit/index.html").read_text(encoding="utf-8")
    for row in spec["a4_limitations"] + spec.get("a4_resolved", []):
        assert row["id"] in html, f"{row['id']} declared but absent from /audit"
    assert "A4.9" in html, "the screen-reader partial must be published"


def test_no_limitation_contradicts_the_data(site):
    """Defect D-37, as a passing test.

    /audit published "TS-Sentry metrics are unverified" for a full phase after
    the owner supplied them and the card started rendering a verification mark.
    A declared limit that has quietly stopped being true is the same failure as
    a test that has quietly stopped asserting (D-32), pointed the other way.

    A limit must leave the ACTIVE list when it closes — into the resolved list,
    never into nothing.
    """
    spec = json.loads((ROOT / "data/audit-spec.json").read_text(encoding="utf-8"))
    projects = json.loads((ROOT / "data/projects.json").read_text(encoding="utf-8"))

    active = " ".join(r["limitation"].lower() for r in spec["a4_limitations"])
    for p in projects["projects"]:
        if p.get("verified_metrics") and not p.get("metrics_pending"):
            name = p["name"].lower()
            assert not (name in active and "unverified" in active), (
                f"{p['name']} has metrics but an active limitation still calls "
                f"them unverified")


def test_asset_ref_gate_refuses_a_missing_reference():
    """Defect D-44: the FIRST version of this test could not fail.

    It ran against the `site` fixture, which rebuilds — so deleting the
    stylesheet simply regenerated it before the assertion. It passed with the
    file deleted and looked like proof. Only running the negative control
    exposed it.

    It is now a pure function over (pages, present), poisonable directly, and
    the real enforcement is a BUILD GATE that refuses to publish.
    """
    assert "ASSET_REF_MISSING" in reasons(build.gate_asset_refs(
        {"index.html": '<link rel="stylesheet" href="/css/site.css">'}, set()))
    assert "ASSET_REF_MISSING" in reasons(build.gate_asset_refs(
        {"index.html": '<a href="/projects/">x</a>'}, {"css/site.css"}))


def test_asset_ref_gate_accepts_resolvable_references():
    assert build.gate_asset_refs(
        {"index.html": '<link href="/css/site.css"><a href="/projects/">x</a>'},
        {"css/site.css", "projects/index.html"}) == []


def test_real_output_has_no_dangling_references(site):
    """Positive control on the real build."""
    present = {f.relative_to(site).as_posix() for f in site.rglob("*") if f.is_file()}
    pages = {str(p.relative_to(site)): p.read_text(encoding="utf-8")
             for p in site.rglob("*.html")}
    assert build.gate_asset_refs(pages, present) == []


def test_every_page_has_exactly_one_h1(site):
    """C-24."""
    for page in sorted(site.rglob("*.html")):
        html = page.read_text(encoding="utf-8")
        assert len(re.findall(r"<h1\b", html)) == 1, f"{page.name}"


def test_every_page_declares_lang_and_landmarks(site):
    """C-11 lang, C-24 landmarks."""
    for page in sorted(site.rglob("*.html")):
        html = page.read_text(encoding="utf-8")
        assert '<html lang="en">' in html, f"{page.name}"
        for tag in ("<header", "<nav", "<main", "<footer"):
            assert tag in html, f"{page.name} missing {tag}"


# check_animations.py joined this list with defect D-48. Its selftest carries
# the only controls for C-10 and C-14 — including the brace-counter control
# proving the @media body is read rather than stopped at the first inner '}' —
# and the deploy job runs the checker but never its selftest, so those controls
# had no scheduled execution at all. A control that never runs is a decoration.
@pytest.mark.parametrize("tool",
                         ["check_c33.py", "check_content.py", "check_animations.py"])
def test_checker_selftests_pass(tool, site):
    """Each checker proves its own controls. Their detailed control output is
    printed by the tools themselves and run in CI; these two tests assert the
    verdict so a broken checker fails the suite too.

    The suite count deliberately does NOT absorb every individual control
    inside those tools — inflating the number by re-counting assertions is the
    overclaiming C-27 forbids. /audit states what the count covers."""
    import subprocess
    r = subprocess.run([sys.executable, f"tools/{tool}", "--selftest"],
                       cwd=ROOT, capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr


@pytest.mark.parametrize("tool",
                         ["check_c33.py", "check_content.py", "check_animations.py"])
def test_checkers_accept_the_real_repo(tool, site):
    """Positive control at the repo level: the checkers must not refuse the
    real thing, or they would be gates that refuse everything."""
    import subprocess
    r = subprocess.run([sys.executable, f"tools/{tool}"],
                       cwd=ROOT, capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr


def test_external_links_carry_noopener(site):
    """C-20."""
    for page in sorted(site.rglob("*.html")):
        html = page.read_text(encoding="utf-8")
        for m in re.finditer(r'<a\b[^>]*href="https?://[^"]+"[^>]*>', html):
            assert 'rel="noopener noreferrer"' in m.group(), f"{page.name}: {m.group()}"


# --- Defect D-48: /audit must not promise a measurement nothing produces ----
#
# Nine of the fourteen A1/A2 cells rendered "— AT DEPLOY" for the whole of
# v1.0.0, under a footnote stating such cells "ARE MEASURED BY CI AT PUBLISH
# TIME". Eight of them had no writer anywhere in the repository, and the ninth
# (axe) had a writer flag that no workflow ever passed. Same class as D-37 — a
# published statement that was not true — pointed the other way: the page
# under-reported a posture that the gates genuinely enforced.
#
# These are the controls that would have caught it.

def test_every_a2_row_has_a_producer_or_a_declared_basis():
    """Every /audit charter-check row must be decided by something.

    Either a gate in tools/gate_status.py runs it, or the row declares the
    dated human observation it rests on. A row with neither renders
    "— AT DEPLOY" forever, which is what D-48 was.
    """
    import gate_status

    spec = json.loads((ROOT / "data/audit-spec.json").read_text(encoding="utf-8"))
    produced = {g.key for g in gate_status.GATES}

    for row in spec["a2_charter_checks"]:
        key = row["key"]
        gated = key in produced
        observed = bool(row.get("basis") and row.get("evidence_url"))
        assert gated or observed, (
            f"{row['id']} ({key}) has no gate in gate_status.GATES and declares "
            f"no observed basis, so its cell can only ever read '— AT DEPLOY'")
        assert not (gated and observed), (
            f"{row['id']} ({key}) claims both a machine gate and a human "
            f"observation; the page can only render one, so the other is a "
            f"claim nothing checks")


def test_a1_axe_cell_has_a_writer_that_is_actually_invoked():
    """--axe existed and was never passed. A flag no caller uses is not a writer.

    tools/write_audit.py has accepted --axe since P3.5, and its own docstring
    showed it. No workflow ever passed it, so A1.2 could not fill. Asserting the
    flag exists would have passed throughout the defect; the call site is the
    thing that has to be checked.
    """
    workflow = (ROOT / ".github/workflows/measure-live.yml").read_text(encoding="utf-8")
    for flag in ("--lighthouse", "--vnu", "--axe", "--gates"):
        assert flag in workflow, (
            f"write_audit.py accepts {flag} but measure-live.yml never passes "
            f"it, so the cell it fills stays empty forever (D-48)")


def test_a2_observation_rows_never_render_a_verification_mark(site):
    """C-27: a check mark means a machine verified it.

    Rows resting on a person having looked publish the observation and its
    date. Rendering the same mark for both would make the page unable to say
    which of its own claims were machine-checked.
    """
    html = (site / "audit/index.html").read_text(encoding="utf-8")
    spec = json.loads((ROOT / "data/audit-spec.json").read_text(encoding="utf-8"))

    rows = {}
    for chunk in html.split('<div class="audit-row audit-row--a2">')[1:]:
        cell = chunk.split("</div>")[0]
        found = re.search(r">(A2\.\d)<", cell)
        if found:
            rows[found.group(1)] = cell

    for row in spec["a2_charter_checks"]:
        if not row.get("basis"):
            continue
        cell = rows[row["id"]]
        assert "mark--check" not in cell, (
            f"{row['id']} rests on observation but renders a verification mark")
        assert row["evidence_label"] in cell, (
            f"{row['id']} must link the record its claim rests on")


def test_scheduled_workflows_publish_what_they_commit():
    """D-45, D-46, D-47: a bot commit that never deploys is a silent no-op.

    A push made with the default GITHUB_TOKEN does not trigger other workflows
    — GitHub's guard against recursive runs — so a scheduled job that commits
    must dispatch the deploy explicitly. Dispatching needs `actions: write`,
    and declaring a permissions block sets every scope NOT listed to `none`,
    so the two have to be asserted together: D-47 was the dispatch step being
    present and unable to work.

    Ref: GitHub Actions docs, "Triggering a workflow from a workflow" and
    "Assigning permissions to jobs".
    """
    # dependabot-auto-merge.yml joined the list 2026-08-25 (D-63): a merge made
    # with GITHUB_TOKEN creates no push run, so it too must dispatch the deploy.
    for name in ("measure-live.yml", "refresh-stats.yml", "dependabot-auto-merge.yml"):
        text = (ROOT / ".github/workflows" / name).read_text(encoding="utf-8")
        assert "gh workflow run deploy.yml" in text, (
            f"{name} commits and pushes but never dispatches a deploy, so its "
            f"output would never reach the site (D-45/D-46)")
        assert re.search(r"^permissions:(?:\n\s+\w[\w-]*:\s*\w+)*\n\s+actions:\s*write",
                         text, re.M) or "actions: write" in text, (
            f"{name} dispatches a workflow but does not declare actions: write, "
            f"so the dispatch returns 403 (D-47)")


# --- P4.1: the v1.1 motion amendment ----------------------------------------

def test_exactly_one_reduced_motion_block_ships(site):
    """C-10 says ONE lever. Two blocks is two levers.

    Structural as well as contractual: check_animations.reduced_motion_body()
    locates the block with .search() and reads the FIRST match only, so a
    second block anywhere in the served CSS would be invisible to the gate that
    polices this very condition.
    """
    css = "\n".join(path.read_text(encoding="utf-8") for path in (site / "css").glob("*.css"))
    assert css.count("prefers-reduced-motion") == 1, (
        f"{css.count('prefers-reduced-motion')} reduced-motion blocks ship; "
        f"C-10's lever must be singular (STEP-08 requirement 3.5)")
    for page in site.rglob("*.html"):
        html = page.read_text(encoding="utf-8")
        sheets = re.findall(r'<link rel="stylesheet" href="(/css/[^"?]+)', html)
        assert sheets.count("/css/site.css") == 1, page
        linked = "\n".join((site / name[1:]).read_text(encoding="utf-8") for name in sheets)
        assert linked.count("prefers-reduced-motion") == 1, page
        assert (".flow-scene{" in linked) == ('class="diagram-wrap"' in html), page
        assert ("NotoNastaliqUrdu-Regular.woff2" in linked) == ('id="library-title"' in html), page


def test_scrubbed_animation_never_publishes_a_millisecond_value():
    """Requirement 3.3: no invented millisecond value anywhere.

    A3.6 is bound to scroll position, not to a clock. Publishing any ms figure
    for it would be a fabricated measurement on the page whose entire purpose
    is that it does not fabricate measurements (C-27, C-35).
    """
    spec = json.loads((ROOT / "data/audit-spec.json").read_text(encoding="utf-8"))
    scrubbed = [r for r in spec["a3_animations"] if r["duration_type"] == "scrubbed"]
    assert scrubbed, "no scrubbed entry declared; this guard would pass vacuously"

    html = (ROOT / "_site/audit/index.html").read_text(encoding="utf-8")
    for row in scrubbed:
        assert not re.search(r"\d\s*ms\b", row["duration"]), (
            f"{row['id']} declares duration {row['duration']!r}, which carries a "
            f"millisecond value for an animation that has no duration")
        assert row["duration"] in html, (
            f"{row['id']}'s duration is not rendered on /audit")


def test_every_declared_animation_reaches_the_published_page():
    """C-12: the ledger on /audit IS the declaration. A declared animation that
    never renders would be a list nobody can check against the site."""
    spec = json.loads((ROOT / "data/audit-spec.json").read_text(encoding="utf-8"))
    html = (ROOT / "_site/audit/index.html").read_text(encoding="utf-8")
    for row in spec["a3_animations"]:
        assert f">{row['id']}<" in html, f"{row['id']} is declared but not published"
    assert f"{len(spec['a3_animations']):02d} ANIMATIONS SHIP" in html.upper(), (
        "the published count is not derived from the declared list")


@pytest.mark.parametrize("duration_type", ["ms", "scrubbed", "none"])
def test_duration_type_enum_is_closed(duration_type):
    """The schema admits exactly three kinds of duration, each meaning what it
    says: a clock time, scrubbed to scroll, or none because the entry is not a
    timed animation at all (A3.2 is native scrolling).

    Ruling condition (1) named `ms | scrubbed`; `none` was confirmed by the
    director at the P4.1 review stop, because forcing a millisecond type onto
    native scroll would be exactly the invented value that condition forbids.
    """
    spec = json.loads((ROOT / "data/audit-spec.json").read_text(encoding="utf-8"))
    allowed = {"ms", "scrubbed", "none"}
    for row in spec["a3_animations"]:
        assert row["duration_type"] in allowed, (
            f"{row['id']} declares duration_type {row['duration_type']!r}, "
            f"outside the closed enum {sorted(allowed)}")
    assert any(r["duration_type"] == duration_type for r in spec["a3_animations"]), (
        f"no entry uses duration_type {duration_type!r}; if that is intended, "
        f"remove it from the enum rather than leaving an unused value")


# --- P4.2: light mode ------------------------------------------------------

def _light_mapping_blocks(css: str) -> list[str]:
    """The two blocks that remap the semantic tokens to the light palette."""
    media = re.search(
        r"@media \(prefers-color-scheme: light\)\s*\{\s*"
        r":root:not\(\[data-theme=\"dark\"\]\)\s*\{(.*?)\}", css, re.S)
    manual = re.search(r":root\[data-theme=\"light\"\]\s*\{(.*?)\}", css, re.S)
    return [m.group(1) for m in (media, manual) if m]


def test_both_light_mappings_are_identical():
    """CSS cannot OR a media query with a plain selector, so the light mapping
    is stated twice — once for the system preference, once for the manual
    toggle. That is the design's ONE accepted duplication, and it is of
    pointers, never of colour values.

    A drift between them would ship two different light modes: one for visitors
    whose OS says light, another for visitors who pressed the button. Nobody
    would see both, so nobody would notice.
    """
    css = (ROOT / "static/css/tokens.css").read_text(encoding="utf-8")
    blocks = _light_mapping_blocks(css)
    assert len(blocks) == 2, (
        f"expected both light mapping blocks, found {len(blocks)}")

    def norm(b):
        return sorted(line.strip() for line in b.split(";")
                      if line.strip() and "color-scheme" not in line)

    assert norm(blocks[0]) == norm(blocks[1]), (
        "the prefers-color-scheme mapping and the [data-theme] mapping have "
        "drifted; they must remap the same tokens to the same values")


def test_every_dark_token_has_a_light_counterpart():
    """Both directions. A dark token with no light value renders unthemed — the
    dark ink on a light background, or worse, invisible. A light token with no
    dark counterpart is a value nothing uses.
    """
    css = (ROOT / "static/css/tokens.css").read_text(encoding="utf-8")
    found = {"dark": set(), "light": set()}
    for theme, name in re.findall(r"^\s*--(dark|light)-([\w-]+):", css, re.M):
        found[theme].add(name)
    assert found["dark"] == found["light"], (
        f"palette tokens do not pair up: dark-only={found['dark'] - found['light']}, "
        f"light-only={found['light'] - found['dark']}")
    assert found["dark"], "no palette tokens found at all — the parser or the "\
                          "naming convention has changed"


def test_semantic_tokens_never_hold_a_colour_literal():
    """The semantic tokens are pointers. A literal creeping back into one would
    pin that token to a single theme, silently, while every other token themed
    around it."""
    css = (ROOT / "static/css/tokens.css").read_text(encoding="utf-8")
    for name in ("--bg", "--ink", "--body", "--bright", "--dim", "--accent",
                 "--rule-mid", "--rule-faint", "--row-tint"):
        for m in re.finditer(rf"^\s*{re.escape(name)}:\s*([^;]+);", css, re.M):
            value = m.group(1).strip()
            assert value.startswith("var("), (
                f"{name} holds {value!r}; semantic tokens must point at a "
                f"palette token so both themes stay reachable")
