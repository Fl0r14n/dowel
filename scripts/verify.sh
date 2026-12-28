#!/usr/bin/env bash
# The same sequence CI runs, in the same order, failing on the first red step.
set -euo pipefail
cd "$(dirname "$0")/.."
bun fmt --check
bun run typecheck
bun lint --no-script
bun test --parallel
bun run build
bun run smoke
echo "✓ format, typecheck, lint, tests, build and smoke all pass"
