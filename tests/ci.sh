#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
npm run lint
npm run typecheck
npm test
node --import tsx tests/check-stair-contact.mjs
node --import tsx tests/doorway-route.mjs
npm run build
npm run size
npm run privacy
npm run smoke
npm run smoke:friends
