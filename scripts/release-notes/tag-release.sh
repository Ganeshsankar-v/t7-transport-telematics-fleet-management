#!/usr/bin/env bash
# Creates the annotated release tag vX.Y.Z on main after a successful production deploy.
# Called only by the tag-release job in .github/workflows/deploy-aws.yml and release-mobile.yml.
#
#   scripts/release-notes/tag-release.sh <REL-x.y.z> <deployed-sha> <git-ref> [message-file]
#
#   TAG_DRY_RUN=1   check everything and print the tag it would create; create and push nothing.
#
# Safety rules (Rule 05, git-branching-strategy.md "Versions and tags"):
#   - the workflow ran from release/x.y.z (matching the version), hotfix/* or main;
#   - the deployed commit is already merged into origin/main - otherwise fail, nothing is tagged;
#   - the tag goes on the main commit that brought the release in, and that commit's tree must equal the deployed tree;
#   - an existing tag is never moved: same commit = skip, other commit = fail.
set -euo pipefail

fail() { echo "::error::tag-release: $*" >&2; exit 1; }
info() { echo "tag-release: $*"; }

[ $# -ge 3 ] || fail "usage: tag-release.sh <REL-x.y.z> <deployed-sha> <git-ref> [message-file]"
VERSION="$1"; SHA="$2"; REF="$3"; MESSAGE_FILE="${4:-}"

[[ "$VERSION" =~ ^REL-([0-9]+\.[0-9]+\.[0-9]+)$ ]] || fail "version '$VERSION' is not REL-x.y.z"
SEMVER="${BASH_REMATCH[1]}"
TAG="v$SEMVER"

case "$REF" in
  "refs/heads/release/$SEMVER" | refs/heads/hotfix/* | refs/heads/main) ;;
  *) fail "workflow ref '$REF' is not release/$SEMVER, hotfix/* or main - tag $TAG by hand after checking (git-branching-strategy.md)" ;;
esac

git fetch --quiet --no-tags origin "+refs/heads/main:refs/remotes/origin/main"
git fetch --quiet origin "+refs/tags/v*:refs/tags/v*" || true

SHA="$(git rev-parse --verify "$SHA^{commit}")" || fail "commit $SHA not found"
MAIN="refs/remotes/origin/main"

if ! git merge-base --is-ancestor "$SHA" "$MAIN"; then
  fail "deployed commit ${SHA:0:12} is not merged into main yet. Merge the release PR into main, then re-run this failed job. No tag was created."
fi

# The main commit that brought the release in: the deployed commit itself if it is on main's first-parent chain,
# otherwise the first first-parent commit of main that descends from it (the release merge commit).
if git rev-list --first-parent "$MAIN" | grep -qx "$SHA"; then
  TARGET="$SHA"
else
  TARGET="$(git rev-list --first-parent --ancestry-path --reverse "$SHA..$MAIN" | head -n 1)"
  [ -n "$TARGET" ] || fail "could not find the main merge commit for ${SHA:0:12} - tag $TAG by hand"
fi

if [ "$(git rev-parse "$TARGET^{tree}")" != "$(git rev-parse "$SHA^{tree}")" ]; then
  fail "main commit ${TARGET:0:12} does not have the same content as the deployed commit ${SHA:0:12} - tag $TAG by hand after checking"
fi

if EXISTING="$(git rev-parse -q --verify "refs/tags/$TAG^{commit}")"; then
  if [ "$EXISTING" = "$TARGET" ]; then
    info "tag $TAG already exists on ${TARGET:0:12} - nothing to do"
    exit 0
  fi
  fail "tag $TAG already exists on ${EXISTING:0:12}, not on ${TARGET:0:12}. Tags are never moved - OPS must investigate"
fi

MESSAGE="Release $VERSION"
if [ -n "$MESSAGE_FILE" ] && [ -s "$MESSAGE_FILE" ]; then
  MESSAGE="$(printf 'Release %s\n\n%s' "$VERSION" "$(cat "$MESSAGE_FILE")")"
fi

if [ "${TAG_DRY_RUN:-}" = "1" ]; then
  info "DRY RUN - would create annotated tag $TAG on ${TARGET} (deployed ${SHA:0:12})"
  printf '%s\n' "$MESSAGE"
  exit 0
fi

git -c user.name="github-actions[bot]" -c user.email="41898282+github-actions[bot]@users.noreply.github.com" \
  tag -a "$TAG" -m "$MESSAGE" "$TARGET"
git push origin "refs/tags/$TAG"
info "created and pushed $TAG on ${TARGET}"
echo "tag=$TAG" >> "${GITHUB_OUTPUT:-/dev/null}"
echo "tag_commit=$TARGET" >> "${GITHUB_OUTPUT:-/dev/null}"
