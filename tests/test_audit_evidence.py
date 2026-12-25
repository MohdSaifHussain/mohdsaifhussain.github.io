"""The meaning of the published marks, and the release freshness guard."""
from types import SimpleNamespace

import build
from tools import audit_evidence as evidence


def test_verdicts_use_source_values_and_do_not_infer_unmeasured_passes():
    assert evidence.verdicts({}) == {}
    row = dict(url=build.BASE_URL + "/", profile="mobile", cls=0, lcp_ms=1500,
               transfer_bytes=500_000)
    detail = {
        "lighthouse": {"worst": dict.fromkeys(evidence.CATEGORIES, 100), "runs": [row]},
        "axe": {"total_violations": 0}, "validator": {"errors": 0},
        "contrast": {"rows": [{"aa": True}]},
    }
    result = evidence.verdicts(detail)
    assert len(result) == 7 and all(result.values()) and "inp" not in result
    row.update(cls=.0001, lcp_ms=1500.1, transfer_bytes=500_001)
    detail["lighthouse"]["worst"]["performance"] = 99
    detail["axe"]["total_violations"] = detail["validator"]["errors"] = 1
    detail["contrast"]["rows"].append({"aa": False})
    assert set(evidence.verdicts(detail)) == set(result)
    assert not any(evidence.verdicts(detail).values())


def test_defect_register_counts_reports_once_including_standalone_entries():
    text = "| D-01 | mentions D-09 |\n| D-01 | again |\n### D-30 — report\n"
    assert evidence.defect_ids(text) == {"D-01", "D-30"}


def test_release_refuses_stale_inputs_or_incomplete_coverage(monkeypatch):
    # This fixture is independent of which scores the latest run happened to get.
    paths = [page[4] for page in build.PAGES]
    runs = [dict(url=build.BASE_URL + path, profile=profile, lcp_ms=1800, cls=0,
                 transfer_bytes=210_000, **dict.fromkeys(evidence.CATEGORIES, 98))
            for path in paths for profile in ["mobile", "desktop"] for _ in range(3)]
    doc = {
        "as_of_display": "fixture", "measured_against": build.BASE_URL + " (published origin)",
        "gates": {"commit": "a" * 40},
        "detail": {"lighthouse": {"worst": dict.fromkeys(evidence.CATEGORIES, 98), "runs": runs},
                   "axe": {"total_violations": 0}, "validator": {"errors": 0},
                   "contrast": {"rows": [{"aa": True}]}},
    }
    doc["measured"] = dict.fromkeys(evidence.verdicts(doc["detail"]), "fixture")
    changed = False
    def git(args, **kwargs):
        if args[1] == "diff":
            assert "templates" in args and ":(exclude)data/generated/audit.json" in args
            return SimpleNamespace(returncode=int(changed))
        return SimpleNamespace(returncode=0)
    monkeypatch.setattr(evidence.subprocess, "run", git)
    def issues():
        return {code for code, _ in evidence.release_problems(doc, build.ROOT, build.BASE_URL, paths)}
    assert not issues()  # real missed targets can be published
    changed = True
    assert issues() == {"AUDIT_STALE"}
    changed = False
    runs[-1] = runs[0]  # still thirty reports, one missing and one duplicate
    assert issues() == {"AUDIT_INCOMPLETE"}
    del doc["measured"]["cls"]
    assert "AUDIT_MISSING_EVIDENCE" in issues()
