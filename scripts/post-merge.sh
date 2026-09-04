#!/usr/bin/env bash
set -euo pipefail

# Keep post-merge setup non-interactive and reproducible.
npm ci --no-audit --no-fund --no-progress
npm run build