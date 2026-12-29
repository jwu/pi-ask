# Releasing @johnnywu/pi-ask

Publish locally from `main` in [jwu/pi-ask](https://github.com/jwu/pi-ask). The package keeps its npm name and uses `vX.Y.Z` tags starting at `v1.4.0`. Keep the original license, attribution, inherited tags and historical `fork-v*` releases intact. Fetch any upstream changes with `--no-tags`.

## First product release

The previous release was `fork-v1.0.5`. npm already contains 1.3.0, even though latest was 1.0.5. The highest inherited tag was v1.2.0. The first product version is prepared explicitly so semantic-release will not replay older commits. Skip this section once `v1.4.0` is published.

Before tagging, run the checks below. Confirm that neither npm nor origin already has the target version, the changelog covers only this transition and the committed package version is `1.4.0`. On a clean, approved release commit, run the following once.

```sh
git tag -a v1.4.0 -m "Release 1.4.0"
git push --atomic origin main v1.4.0
npm publish --access public
gh release create v1.4.0 --repo jwu/pi-ask --verify-tag --title v1.4.0 --notes "Start independent product releases under @johnnywu/pi-ask. Existing installations keep the same npm source."
```

## Checks

Use Node 24 and npm 11. Check the remote URL, local credentials and package contents. The inherited publishing workflow is restricted to the original repository.

```sh
git status -sb
git remote get-url origin
git fetch origin main --tags
npm whoami
gh auth status
npm view @johnnywu/pi-ask versions dist-tags --json
pnpm check:ci\npnpm typecheck\npnpm test
npm pack --dry-run
```

## Subsequent releases

Run the checks above. Only proceed from a clean branch that contains the first product tag. Conventional commits determine the bump. Use `fix:` or `perf:` for patches, `feat:` for minor releases and a breaking change footer for major releases.

```sh
git merge-base --is-ancestor v1.4.0 HEAD || exit 1
git push origin main
GITHUB_TOKEN="$(gh auth token)" npm run release -- --no-ci --dry-run
```

Review the previous tag, new version, commit range and notes. If the preview includes earlier history, stop and check the fetched tags. After approval, run the release and verify the result.

```sh
GITHUB_TOKEN="$(gh auth token)" npm run release -- --no-ci
npm view @johnnywu/pi-ask version dist-tags
gh release list --repo jwu/pi-ask --limit 3
git status -sb
```

Semantic-release updates the version and changelog and publishes to npm and GitHub. Keep provenance disabled for local publishing. If one step fails, check the remote tag, GitHub release and npm version before recovering only the missing step. Registry processing can delay visibility.
