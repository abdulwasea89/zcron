#!/usr/bin/env bash
# Cut a versioned release from the [Unreleased] section of CHANGELOG.md.
#
#   scripts/release.sh 0.2.0
#
# Moves [Unreleased] under "## [0.2.0] - <today>", starts a fresh empty
# [Unreleased], regenerates the commit log, commits, and creates the annotated
# tag v0.2.0. Nothing is pushed: review, then `git push origin main v0.2.0`.
# Pushing the tag prepares a draft GitHub Release (.github/workflows/release.yml).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CHANGELOG="$ROOT/CHANGELOG.md"
VERSION="${1:-}"

die() { echo "error: $*" >&2; exit 1; }

[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "usage: scripts/release.sh X.Y.Z (semantic version, no leading v)"
cd "$ROOT"
[[ "$(git rev-parse --abbrev-ref HEAD)" == "main" ]] || die "release from main"
[[ -z "$(git status --porcelain)" ]] || die "commit or stash your changes first"
git rev-parse -q --verify "refs/tags/v$VERSION" >/dev/null && die "tag v$VERSION already exists"

python3 - "$CHANGELOG" "$VERSION" <<'PY'
import datetime, re, subprocess, sys
path, version = sys.argv[1], sys.argv[2]
text = open(path, encoding="utf8").read()
m = re.search(r"^## \[Unreleased\]\n(.*?)(?=^## \[|^\[Unreleased\]:)", text, re.S | re.M)
if not m or not re.search(r"^- ", m.group(1), re.M):
    sys.exit("error: [Unreleased] in CHANGELOG.md has no entries to release")
for existing in re.findall(r"^## \[(\d+\.\d+\.\d+)\]", text, re.M):
    if tuple(map(int, existing.split("."))) >= tuple(map(int, version.split("."))):
        sys.exit(f"error: {version} is not newer than released {existing}")
today = datetime.date.today().isoformat()
text = text.replace(m.group(0), f"## [Unreleased]\n\n## [{version}] - {today}\n{m.group(1)}", 1)
remote = subprocess.run(["git", "remote", "get-url", "origin"], capture_output=True, text=True).stdout.strip()
repo = re.sub(r"(\.git)?$", "", re.sub(r"^git@github\.com:", "https://github.com/", remote))
previous = re.findall(r"^## \[(\d+\.\d+\.\d+)\]", text, re.M)
older = previous[1] if len(previous) > 1 else None
links = [f"[Unreleased]: {repo}/compare/v{version}...HEAD",
         f"[{version}]: {repo}/" + (f"compare/v{older}...v{version}" if older else f"releases/tag/v{version}")]
text = re.sub(r"^\[Unreleased\]:.*$", "\n".join(links), text, count=1, flags=re.M)
open(path, "w", encoding="utf8").write(text)
print(f"CHANGELOG.md: released {version} ({today})")
PY

python3 docs/tools/generate_changelog.py >/dev/null || echo "warning: commit log not regenerated"
git add CHANGELOG.md docs/history/commit-log.md
git commit -q -m "chore(release): v$VERSION"
git tag -a "v$VERSION" -m "Zcron v$VERSION"
echo "Created commit and tag v$VERSION. Review with: git show v$VERSION"
echo "Publish with:  git push origin main v$VERSION"
