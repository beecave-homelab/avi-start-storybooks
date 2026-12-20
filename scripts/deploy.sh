#!/bin/sh
# Publish only the already reviewed, committed site. Never force-push.
set -eu
cd "$(git rev-parse --show-toplevel)"
test -z "$(git status --porcelain -- docs)" || { echo "Commit docs first" >&2; exit 1; }
git fetch origin refs/heads/gh-pages
parent=$(git rev-parse FETCH_HEAD)
tree=$(git rev-parse HEAD:docs)
if [ "$tree" = "$(git rev-parse "$parent^{tree}")" ]; then
  echo "Published tree already matches."
  exit 0
fi
commit=$(git commit-tree "$tree" -p "$parent" -m "Publish bookshelf from $(git rev-parse --short HEAD)")
git push origin "$commit:refs/heads/gh-pages"
