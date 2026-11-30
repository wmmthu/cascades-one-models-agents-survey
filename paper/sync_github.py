"""Mirror paper/ and slides/ into a local clone of the GitHub repo, rebuild the README paper list, commit and push.

usage: python sync_github.py [--repo NAME] [--repo-dir DIR] [--public] [--message MSG] [--no-push]

Needs git and the GitHub CLI (`gh`) logged in. On the first run it creates the repo under the logged-in
account (private unless --public) and a local clone in ../github/<NAME>; commits use the account's
GitHub noreply address, set in the clone only. Build logs and .aris/ are skipped, as in sync_hf.py.
"""
import argparse
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent          # .../AuoResearch/paper
ROOT = HERE.parent                              # .../AuoResearch
SOURCES = {"paper": ROOT / "paper", "slides": ROOT / "slides"}
IGNORE = shutil.ignore_patterns("build.log", "*.blg", "*.aux", "*.bbl", "*.log", "*.out", "*.synctex.gz",
                                ".aris", "__pycache__", "*.pyc")
DESCRIPTION = ("Paper list (newest first) and source of an evidence-graded survey of industrial search, "
               "advertising and recommendation in the LLM era, 2023-2026")
GITIGNORE = "build.log\n*.blg\n*.aux\n*.bbl\n*.log\n*.out\n*.synctex.gz\n.aris/\n__pycache__/\n*.pyc\n"
TRAILER = "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"


def run(cmd, cwd=None, check=True, capture=False):
    p = subprocess.run(cmd, cwd=cwd, text=True, encoding="utf-8", capture_output=capture)
    if check and p.returncode != 0:
        sys.exit(f"failed: {' '.join(map(str, cmd))}\n{p.stderr or ''}")
    return p


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", default="cascades-one-models-agents-survey")
    ap.add_argument("--repo-dir", default=None)
    ap.add_argument("--public", action="store_true", help="only used when the repo is created")
    ap.add_argument("--message", default="Sync survey source, slides and paper list")
    ap.add_argument("--no-push", action="store_true")
    a = ap.parse_args()

    login = run(["gh", "api", "user", "--jq", ".login"], capture=True).stdout.strip()
    uid = run(["gh", "api", "user", "--jq", ".id"], capture=True).stdout.strip()
    full = a.repo if "/" in a.repo else f"{login}/{a.repo}"
    repo_dir = Path(a.repo_dir) if a.repo_dir else ROOT / "github" / full.split("/")[1]
    exists = run(["gh", "repo", "view", full, "--json", "name"], check=False, capture=True).returncode == 0

    if not (repo_dir / ".git").exists():
        repo_dir.parent.mkdir(parents=True, exist_ok=True)
        if exists:
            run(["gh", "repo", "clone", full, str(repo_dir)])
        else:
            repo_dir.mkdir(parents=True, exist_ok=True)
            run(["git", "init", "-b", "main"], cwd=repo_dir)
        run(["git", "config", "user.name", login], cwd=repo_dir)
        run(["git", "config", "user.email", f"{uid}+{login}@users.noreply.github.com"], cwd=repo_dir)

    for name, src in SOURCES.items():
        dst = repo_dir / name
        if dst.exists():
            shutil.rmtree(dst)
        shutil.copytree(src, dst, ignore=IGNORE)
    (repo_dir / ".gitignore").write_text(GITIGNORE, encoding="utf-8")
    run([sys.executable, "-I", "-X", "utf8", str(HERE / "data" / "make_readme.py"), str(repo_dir / "README.md")])

    run(["git", "add", "-A"], cwd=repo_dir)
    if run(["git", "diff", "--cached", "--quiet"], cwd=repo_dir, check=False).returncode == 0:
        print("nothing to commit")
    else:
        run(["git", "commit", "-q", "-m", a.message, "-m", TRAILER], cwd=repo_dir)
        print(run(["git", "log", "-1", "--format=%h %s"], cwd=repo_dir, capture=True).stdout.strip())

    if not exists:
        vis = "--public" if a.public else "--private"
        run(["gh", "repo", "create", full, vis, "--description", DESCRIPTION, "--source", str(repo_dir), "--remote", "origin"])
        print(f"created {full} ({vis[2:]})")
    if not a.no_push:
        run(["git", "push", "-u", "origin", "main"], cwd=repo_dir)
        print(f"pushed to https://github.com/{full}")


if __name__ == "__main__":
    main()
