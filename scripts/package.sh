#!/usr/bin/env bash
# Builds the Chrome Web Store upload zip in dist/.
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(python3 -c "import json;print(json.load(open('manifest.json'))['version'])")
out="dist/account-switcher-for-claude-$version.zip"
mkdir -p dist
rm -f "$out"
zip -q -r "$out" manifest.json background.js core.js content.js popup.html popup.js \
  icons/icon-16.png icons/icon-32.png icons/icon-48.png icons/icon-128.png
echo "$out"
