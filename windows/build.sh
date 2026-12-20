#!/bin/sh
# Tạo bộ cài Windows (.exe). Cần: npm i -g @neutralinojs/neu, makensis (gói nsis).
set -e
ROOT=$(cd "$(dirname "$0")/.." && pwd); W=$(mktemp -d)
cd "$W" && neu create sotay >/dev/null && cd sotay
rm -rf resources && mkdir resources && (cd "$ROOT" && git archive HEAD) | tar -x -C resources --exclude=windows --exclude=README.md
cp "$ROOT/windows/neutralino.config.json" . && neu build --release --embed-resources >/dev/null
cp dist/SoTayTDVOTC/SoTayTDVOTC-win_x64.exe "$ROOT/windows/SoTayTDVOTC.exe"
cd "$ROOT/windows" && makensis -V2 setup.nsi && rm SoTayTDVOTC.exe && echo "Xong: windows/SoTayTDVOTC-Setup-*.exe"
