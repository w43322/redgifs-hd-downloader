#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
OUT_FILE="$ROOT_DIR/dist/redgifs-hd-downloader.user.js"

mkdir -p "$ROOT_DIR/dist"

cat <<'EOF' > "$OUT_FILE"
// ==UserScript==
// @name         RedGIFs HD Downloader
// @namespace    https://github.com/w43322/redgifs-hd-downloader
// @version      2.1.0
// @description  Injects a native-style HD MP4 download button with file size into RedGIFs player sidebars
// @author       w43322
// @homepageURL  https://github.com/w43322/redgifs-hd-downloader
// @supportURL   https://github.com/w43322/redgifs-hd-downloader/issues
// @downloadURL  https://raw.githubusercontent.com/w43322/redgifs-hd-downloader/main/dist/redgifs-hd-downloader.user.js
// @updateURL    https://raw.githubusercontent.com/w43322/redgifs-hd-downloader/main/dist/redgifs-hd-downloader.user.js
// @match        https://www.redgifs.com/*
// @match        https://redgifs.com/*
// @grant        GM_xmlhttpRequest
// @grant        GM_download
// @connect      api.redgifs.com
// @connect      *.redgifs.com
// @connect      *
// ==/UserScript==

EOF

for file in api.js dom.js button.js main.js; do
    echo "// --- src/$file ---" >> "$OUT_FILE"
    cat "$ROOT_DIR/src/$file" >> "$OUT_FILE"
    echo "" >> "$OUT_FILE"
done

echo "Built $OUT_FILE"
