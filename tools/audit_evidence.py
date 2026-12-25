"""C-30. Evaluate recorded tool output, independent of the displayed rounding."""
from __future__ import annotations

from collections import Counter
import re
import subprocess

from tools.write_audit import is_home, worst_median

CATEGORIES = ("performance", "accessibility", "best-practices", "seo")


def verdicts(detail):
    """Only assign a verdict where a producer actually returned a result."""
    result = {}
    lh = detail.get("lighthouse", {})
    scores = lh.get("worst", {})
    if all(k in scores for k in CATEGORIES):
        result["lighthouse"] = all(scores[k] == 100 for k in CATEGORIES)
    for key, metric, limit, predicate in [
        ("lcp", "lcp_ms", 1500, None),
        ("cls", "cls", 0, None),
        ("transfer", "transfer_bytes", 500_000, is_home),
    ]:
        value = worst_median(lh.get("runs", []), metric, predicate)
        if value is not None:
            result[key] = value <= limit
    for key, field in [("axe", "total_violations"), ("validator", "errors")]:
        count = detail.get(key, {}).get(field)
        if count is not None:
            result[key] = count == 0
    rows = detail.get("contrast", {}).get("rows", [])
    if rows:
        result["contrast"] = all(row.get("aa") is True for row in rows)
    return result


def defect_ids(text):
    """Count distinct log entries, including standalone D-30, never references."""
    return set(re.findall(r"^(?:\| |### )(D-\d+)\b", text, re.M))


def release_problems(doc, root, base, paths):
    """A release must carry measurements of its inputs. The CI report itself
    necessarily changes in the subsequent bot commit. Ordinary builds have
    to be deployable before this check can succeed.
    """
    issues = []
    detail = doc.get("detail", {})
    gates = doc.get("gates", {})
    sha = gates.get("commit", "")
    expected = {(base + path, profile): 3 for path in paths for profile in ("mobile", "desktop")}
    metrics = (*CATEGORIES, "lcp_ms", "cls", "transfer_bytes")
    runs = detail.get("lighthouse", {}).get("runs", [])
    cells = Counter((r.get("url"), r.get("profile")) for r in runs
                    if all(isinstance(r.get(k), (float, int)) for k in metrics))
    if cells != expected or len(runs) != sum(expected.values()):
        issues.append(("AUDIT_INCOMPLETE", "need three complete reports per URL and profile"))
    required = {"lighthouse", "axe", "validator", "contrast", "lcp", "cls", "transfer"}
    if (not doc.get("as_of_display") or not doc.get("measured_against", "").startswith(base + " ")
            or not required.issubset(doc.get("measured", {}))
            or not required.issubset(verdicts(detail))):
        issues.append(("AUDIT_MISSING_EVIDENCE", "missing date, published origin or results"))
    def git(*args):
        return subprocess.run(["git", *args], cwd=root, capture_output=True).returncode
    if (not re.fullmatch("[0-9a-f]{40}", sha)
            or git("merge-base", "--is-ancestor", sha, "HEAD")
            or git("diff", "--quiet", sha, "HEAD", "--", "build.py", "static", "templates",
                   "tools", "data", "assets", "docs/DEFECTS.md", "tests", ".github/workflows",
                   ":(exclude)data/generated/audit.json")):
        issues.append(("AUDIT_STALE", "run measure-live on the deployed release inputs"))
    return issues
