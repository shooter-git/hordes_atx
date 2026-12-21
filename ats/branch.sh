#!/usr/bin/env bash
# Commits a packed creation project (node ats/pack.mjs <dir>) to the branch
# All the Spaces follows, `ats` unless ATS_BRANCH says otherwise, and pushes it
# to origin. Run it from a checkout of main at the commit that was packed:
#   bash ats/branch.sh <dir>
# Each change on main that changes the creation becomes one commit there, its
# first line the change's own, which the app shows with the update. Nothing is
# committed when the creation came out the same, or when main has moved on (the
# run for the newer commit publishes that).
set -euo pipefail

dir=$(cd "$1" && pwd)
branch=${ATS_BRANCH:-ats}
sha=$(git rev-parse HEAD)
repo=$(git rev-parse --absolute-git-dir)

tip=$(git ls-remote origin refs/heads/main | cut -f1)
if [ "$tip" != "$sha" ]; then
  echo "main is at ${tip:-nothing} now, not $sha: leaving $branch to that run"
  exit 0
fi

# A pull request's title rather than GitHub's "Merge pull request #n from …".
subject=$(git log -1 --format=%s "$sha")
case $subject in
  'Merge pull request'*)
    title=$(git log -1 --format=%b "$sha" | sed -n '/[^[:space:]]/{p;q}')
    if [ -n "$title" ]; then subject=$title; fi
    ;;
esac

cat > "$dir/README.md" <<'EOF'
# Hordes ATX for All the Spaces

This branch is written by the Verify workflow on `main`: each commit is the
creation project `node ats/pack.mjs` makes from a commit on `main`, for an All the
Spaces creation to follow (Newest on a branch, `ats`). Change the game on `main`;
commits here are replaced by the next pack. See `ats/README.md` on `main`.
EOF

# The project's own tree, built in an index of its own: the checkout's index,
# .gitignore and Git LFS attributes don't apply to it.
index=$(mktemp)
rm -f "$index"
GIT_INDEX_FILE=$index git --git-dir="$repo" --work-tree="$dir" -C "$dir" add --all --force .
tree=$(GIT_INDEX_FILE=$index git --git-dir="$repo" write-tree)
rm -f "$index"

parent=
if [ -n "$(git ls-remote origin "refs/heads/$branch")" ]; then
  git fetch --quiet --no-tags --depth=1 origin "refs/heads/$branch"
  parent=$(git rev-parse FETCH_HEAD)
  if [ "$(git rev-parse "$parent^{tree}")" = "$tree" ]; then
    echo "The creation is the same as $branch's ${parent:0:7}: nothing to commit"
    exit 0
  fi
fi

commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m "$subject" -m "Packed from main at $sha.")
git push --quiet origin "$commit:refs/heads/$branch"
echo "$branch is at ${commit:0:7}: $subject"
