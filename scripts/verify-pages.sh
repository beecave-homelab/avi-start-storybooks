#!/bin/sh
# Allow GitHub Pages time to build and invalidate cached responses.
set -eu
cd "$(git rev-parse --show-toplevel)"
base=https://beecave-homelab.github.io/avi-start-storybooks/
revision=$(git rev-parse HEAD)
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT

verify_site() {
    for file in docs/*; do
        name=${file#docs/}
        if [ "$name" = index.html ]; then name=''; fi
        if ! curl -fsS --max-time 30 "$base$name?rev=$revision&attempt=$attempt" -o "$tmp" ||
           ! cmp -s "$file" "$tmp"; then
            echo "Waiting for $file on GitHub Pages" >&2
            return 1
        fi
    done
}

attempt=1
while ! verify_site; do
    if [ "$attempt" -ge 30 ]; then exit 1; fi
    attempt=$((attempt + 1))
    sleep 10
done
echo "Live bookshelf matches docs at $revision"
