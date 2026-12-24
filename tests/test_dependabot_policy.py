"""Positive and negative controls for the read-only review before auto-merge."""
import json

import pytest

from tools import dependabot_policy as policy


@pytest.mark.parametrize("new, permitted", [
    ("demo==1.2.4", True), ("demo==1.3.0", True), ("demo==2.0.0", False),
    ("demo==1.2.2", False), ("other==1.2.4", False), ("demo>=1.2.4", False),
])
def test_pip_pin(new, permitted):
    assert policy.allowed_pin("requirements.txt", "demo==1.2.3", new) == permitted


def test_all_grouped_pins_must_verify(monkeypatch):
    def tag(path):
        if path.endswith("tags/v4.2.1"):
            return {"object": {"type": "tag", "sha": "annotated"}}
        assert path == "github/codeql-action/git/tags/annotated"
        return {"object": {"type": "commit", "sha": "b" * 40}}

    monkeypatch.setattr(policy, "api", tag)
    prefix = "      - uses: github/codeql-action/"
    pairs = [f"-{prefix}{step}@{'a'*40}  # v4.2.0\n+{prefix}{step}@{'b'*40}  # v4.2.1"
             for step in ("init", "analyze")]
    file = dict(filename=".github/workflows/codeql.yml", status="modified",
                additions=2, deletions=2, patch="\n".join(pairs))
    assert policy.pins_only(file)
    file["patch"] = file["patch"].replace("v4.2.0", "v4.2.1")
    assert policy.pins_only(file)  # Same-release correction
    assert not policy.pins_only(dict(file, additions=3))  # Truncated patch
    assert not policy.pins_only(dict(file, filename="other.yml"))
    file["patch"] = file["patch"].replace("b" * 40, "c" * 40, 1)
    assert not policy.pins_only(file)


def test_only_complete_successful_checks_count():
    runs = [dict(name=name, app={"slug": "github-actions"},
                 status="completed", conclusion="success") for name in policy.REQUIRED]
    response = dict(total_count=len(runs), check_runs=runs)
    assert policy.checks_passed(response)
    assert not policy.checks_passed(dict(total_count=0, check_runs=[]))
    runs[0]["conclusion"] = "skipped"
    assert not policy.checks_passed(response)
    runs[0]["conclusion"] = "failure"
    with pytest.raises(SystemExit):
        policy.checks_passed(response)


def test_only_signed_current_bot_head_reaches_merge(monkeypatch, tmp_path):
    repo = "owner/site"
    head = dict(sha="abc", ref="dependabot/pip/demo", repo={"full_name": repo})
    bot = {"login": policy.BOT}
    pr = dict(head=head, user=bot, commits=1, state="open", draft=False,
              changed_files=1, base={"ref": "main"})
    pin = dict(filename="requirements.txt", status="modified", additions=1,
               deletions=1, patch="-demo==1.2.3\n+demo==1.2.4")
    commit = dict(sha="abc", author=bot, parents=[{}], files=[pin],
                  commit={"verification": {"verified": True}})
    run = dict(head_sha="abc", head_branch=head["ref"],
               pull_requests=[dict(number=7, head={"sha": "abc"})])
    event = tmp_path / "event"
    event.write_text(json.dumps({"workflow_run": run}))
    output = tmp_path / "output"
    monkeypatch.setenv("GITHUB_EVENT_PATH", str(event))
    monkeypatch.setenv("GITHUB_OUTPUT", str(output))
    monkeypatch.setenv("GITHUB_REPOSITORY", repo)
    responses = {f"{repo}/commits/abc": commit, f"{repo}/pulls/7": pr,
                 f"{repo}/commits/abc/check-runs?per_page=100": {}}
    monkeypatch.setattr(policy, "api", responses.__getitem__)
    monkeypatch.setattr(policy, "checks_passed", lambda result: True)
    policy.main()
    assert output.read_text() == "number=7\n"
    for change in [dict(commits=2), dict(user={"login": "someone"}),
                   dict(head=dict(head, sha="new")), dict(draft=True),
                   dict(head=dict(head, repo={"full_name": "other/site"}))]:
        assert not policy.verified(repo, run, dict(pr, **change), commit)
    commit["commit"]["verification"]["verified"] = False
    policy.main()
    assert output.read_text() == "number=7\n"
