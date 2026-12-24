"""Read-only review of a completed Dependabot PR build. Only emit a verified PR number."""
import json
import os
from pathlib import Path
import re
import subprocess
import time


BOT = "dependabot[bot]"
VERSION = r"(?P<version>[0-9]+\.[0-9]+\.[0-9]+)"
PIP = re.compile(r"(?P<name>[A-Za-z0-9_.-]+)==" + VERSION)
ACTION = re.compile(
    r"(?P<prefix> +(?:- )?uses: )(?P<name>[A-Za-z0-9_.-]+/[A-Za-z0-9_./-]+)"
    r"@(?P<sha>[a-f0-9]{40}) +# +v" + VERSION
)
REQUIRED = {"build", "Analyze (actions)", "Analyze (python)"}


def api(path):
    return json.loads(subprocess.check_output(["gh", "api", "repos/" + path]))


def tag_commit(action, version):
    upstream = "/".join(action.split("/")[:2])
    obj = api(f"{upstream}/git/ref/tags/v{version}")["object"]
    if obj["type"] == "tag":  # Annotated tag. Compare commits, not tag objects.
        obj = api(f"{upstream}/git/tags/{obj['sha']}")["object"]
    return obj["sha"] if obj["type"] == "commit" else None


def allowed_pin(path, before, after):
    """Compare the actual pins, including each member of a grouped update."""
    if path in ("requirements.txt", "requirements-audit.txt"):
        pattern = PIP
    elif re.fullmatch(r"\.github/workflows/[\w.-]+\.ya?ml", path):
        pattern = ACTION
    else:
        return False
    old, new = pattern.fullmatch(before), pattern.fullmatch(after)
    if not old or not new or old["name"] != new["name"]:
        return False
    a, b = (tuple(map(int, m["version"].split("."))) for m in (old, new))
    if a[0] != b[0] or b < a:
        return False
    if pattern is PIP:
        return b > a
    # Same-release SHA corrections also need to resolve to the upstream tag.
    return (old["prefix"] == new["prefix"] and old["sha"] != new["sha"]
            and tag_commit(new["name"], new["version"]) == new["sha"])


def pins_only(file):
    lines = file.get("patch", "").split("\n")
    removed = [s[1:] for s in lines if s.startswith("-")]
    added = [s[1:] for s in lines if s.startswith("+")]
    return (file["status"] == "modified"
            and 0 < len(added) == file["additions"] == len(removed) == file["deletions"]
            and all(allowed_pin(file["filename"], a, b) for a, b in zip(removed, added)))


def verified(repo, run, pr, commit):
    head = run["head_sha"]
    return (
        pr["state"] == "open" and not pr["draft"] and pr["base"]["ref"] == "main"
        and pr["head"]["repo"]["full_name"] == repo
        and pr["head"]["ref"] == run["head_branch"]
        and pr["head"]["sha"] == head == commit["sha"]
        and pr["user"]["login"] == BOT == (commit["author"] or {}).get("login")
        and pr["commits"] == 1 and len(commit["parents"]) == 1
        and commit["commit"]["verification"]["verified"]
        and 0 < len(commit["files"]) == pr["changed_files"]
        and all(pins_only(f) for f in commit["files"])
    )


def checks_passed(result):
    checks = result["check_runs"]
    if result["total_count"] != len(checks):
        raise SystemExit("Held: incomplete check results")
    passed = set()
    pending = False
    for check in checks:
        if check["status"] != "completed":
            pending = True
        elif check["conclusion"] == "success" and check["app"]["slug"] == "github-actions":
            passed.add(check["name"])
        elif check["conclusion"] not in ("success", "skipped", "neutral"):
            raise SystemExit("Held: a check failed")
    return not pending and REQUIRED <= passed


def main():
    repo = os.environ["GITHUB_REPOSITORY"]
    run = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text())["workflow_run"]
    pulls = run["pull_requests"]
    if len(pulls) != 1 or pulls[0]["head"]["sha"] != run["head_sha"]:
        raise SystemExit("Held: cannot identify one matching PR")
    number = int(pulls[0]["number"])
    head = run["head_sha"]
    commit = api(f"{repo}/commits/{head}")
    for _ in range(40):
        if checks_passed(api(f"{repo}/commits/{head}/check-runs?per_page=100")):
            break
        time.sleep(30)
    else:
        raise SystemExit("Held: checks missing or incomplete after 20 minutes")
    pr = api(f"{repo}/pulls/{number}")
    if not verified(repo, run, pr, commit):
        print("Held for review: expected one signed Dependabot patch, minor or verified pin correction")
        return
    print(f"Verified PR #{number} at {head}")
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as output:
        print(f"number={number}", file=output)


if __name__ == "__main__":
    main()
