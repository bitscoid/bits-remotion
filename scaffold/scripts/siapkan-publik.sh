#!/usr/bin/env bash
# Mirror the BITS input folders into Remotion's public dir.
#
# Remotion's staticFile() only reads `public/`, but every BITS project keeps its
# inputs in `audio/` and `assets/` (company/workflows/struktur-proyek-video.md).
# This script makes both true at once: inputs stay where the rest of the company
# looks for them, and `public/audio/voiceover.wav` exists for staticFile().
#
#   npm run siapkan        # or: bash scripts/siapkan-publik.sh
#
# Runs automatically before dev/render/still. The mirror is generated, gitignored,
# and never edited by hand.

set -euo pipefail
cd "$(dirname "$0")/.."

rm -rf public/audio public/assets
mkdir -p public

n_audio=0
n_assets=0

if [ -d audio ]; then
  cp -R audio public/audio
  n_audio=$(find public/audio -type f | wc -l | tr -d ' ')
fi

if [ -d assets ]; then
  cp -R assets public/assets
  n_assets=$(find public/assets -type f | wc -l | tr -d ' ')
fi

echo "mirror: audio($n_audio files) assets($n_assets files)"
