#!/bin/sh
set -eu
cd "$(dirname "$0")"
git submodule sync --recursive
git submodule update --init --recursive
while read -r sha url name; do
  actual=$(git -C "$name" rev-parse HEAD)
  test "$actual" = "$sha" || { echo "Bledna wersja: $name" >&2; exit 1; }
  printf '%s %s\n' "$name" "$actual"
done < sources.lock
