# Releasing

Acron uses [Semantic Versioning](https://semver.org/) and a hand-written
[CHANGELOG.md](../CHANGELOG.md) in the [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
format. Every commit is also recorded automatically in the
[commit log](history/commit-log.md).

## While you work

Add a line under `## [Unreleased]` in `CHANGELOG.md` in the same pull request as
the change, under the right heading:

| Heading | For |
| --- | --- |
| `Added` | New features |
| `Changed` | Changes to existing behaviour |
| `Deprecated` | Features that will be removed |
| `Removed` | Features that were removed |
| `Fixed` | Bug fixes |
| `Security` | Vulnerability fixes and dependency security upgrades |

Write for the people who use and run Acron (gym owners, staff, operators), not
for the code: "Members can pause their membership from the app", not
"Add pause endpoint to memberships router". Skip changes nobody would notice.

## Choosing the version

| Change | Bump | Example |
| --- | --- | --- |
| Breaks existing API clients, the mobile app, or requires manual migration steps | major | `1.4.2 → 2.0.0` |
| New features, backwards compatible | minor | `1.4.2 → 1.5.0` |
| Fixes only | patch | `1.4.2 → 1.4.3` |

Before `1.0.0`, minor bumps may contain breaking changes.

## Cutting a release

On an up-to-date, clean `main`:

```bash
scripts/release.sh 0.1.0
git show v0.1.0                 # review the release commit and tag
git push origin main v0.1.0     # publishes the GitHub Release
```

The script moves `[Unreleased]` under the new version with today's date, regenerates
the commit log, commits, and creates the tag. Pushing the tag runs
`.github/workflows/release.yml`, which publishes a GitHub Release whose notes are
that version's changelog section.

Then deploy that exact version: `git checkout v0.1.0 && deploy/deploy.sh up`.
Images are tagged with the commit, so you can roll back by checking out the
previous tag and running `deploy/deploy.sh up` again (migrations only move
forward; restore a backup if a migration must be undone).
