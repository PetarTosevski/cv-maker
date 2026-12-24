#!/usr/bin/env sh
# Every check and browser test, sharing one build. The parts run side by side.
set -u
cd "$(dirname "$0")/.."
pnpm --filter @cv/web build || exit 1
pnpm run --no-bail "/^check:.*/" &
checks=$!
pnpm --filter @cv/web exec playwright test "$@"
browser=$?
wait "$checks" && exit "$browser"
