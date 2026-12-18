#!/usr/bin/env bash
# One-time per machine: put the Remotion headless browser in a shared cache.
#
# Why: without this, `npm install` in every new project re-downloads ~145 MB into
# that project's node_modules/.remotion, and deleting the project throws it away.
#
#   bash scripts/setup-shared-browser.sh
#
# Measured: first run 40-60 s (download + copy), later runs instant.
#
# This script deliberately does NOT use `npx remotion browser ensure` with the
# shared config active: remotion.config.ts points at the shared path this script
# is about to create. On a cold machine that is a chicken-and-egg failure:
#   "browserExecutable was specified ... but the path doesn't exist".
set -euo pipefail

SHARED_ROOT="${HOME:-${USERPROFILE:-}}/.cache/remotion"
SHARED="${SHARED_ROOT}/chrome-headless-shell"
LOCAL="$(pwd)/node_modules/.remotion/chrome-headless-shell"

find_browser() {
  local root="$1"
  [ -d "$root" ] || return 0
  find "$root" -type f \( -name "chrome-headless-shell" -o -name "chrome-headless-shell.exe" \) 2>/dev/null | head -n 1
}

EXISTING="$(find_browser "$SHARED")"
if [ -n "$EXISTING" ] && [ -x "$EXISTING" ]; then
  echo "==> shared browser already present"
  echo "    $EXISTING"
  exit 0
fi

if [ -z "${HOME:-${USERPROFILE:-}}" ]; then
  echo "ERROR: HOME is not set; cannot place the shared browser cache." >&2
  exit 1
fi

# Download with the shared path switched off, so the config cannot interfere.
echo "==> downloading the browser into this project (one time)"
BITS_SHARED_BROWSER=0 npx remotion browser ensure

if [ ! -d "$LOCAL" ]; then
  echo "ERROR: expected $LOCAL after 'browser ensure'" >&2
  exit 1
fi

echo "==> copying to $SHARED"
mkdir -p "$SHARED_ROOT"
rm -rf "$SHARED"
cp -r "$LOCAL" "$SHARED"
BIN="$(find_browser "$SHARED")"
if [ -z "$BIN" ]; then
  echo "ERROR: copied browser tree but found no chrome-headless-shell binary under $SHARED" >&2
  exit 1
fi
chmod +x "$BIN" 2>/dev/null || true

echo "==> removing this project's copy (it is shared now)"
rm -rf "$(pwd)/node_modules/.remotion"

echo
echo "Shared browser: $BIN"
echo "remotion.config.ts already points here; verify with:"
echo "  npx remotion render src/index.ts portrait work/probe.mp4 --concurrency=2"
