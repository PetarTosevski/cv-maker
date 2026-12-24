#!/usr/bin/env sh
# Commits never carry a Co-Authored-By trailer (docs/best-practices.md).
if grep -qiE '^[[:space:]]*co-authored-by:' "$1"; then
  echo "commit-msg: remove the Co-Authored-By trailer (docs/best-practices.md)." >&2
  exit 1
fi
