#!/bin/sh
# Instalator Majstra na Maca z procesorem Apple: dist/Majster-<wersja>-mac-arm64.dmg. Niczego nie publikuje.
# Korzysta z Electrona i electron-buildera z sąsiedniego Modo (tam są zainstalowane), więc nie wymaga npm install.
set -e
cd "$(dirname "$0")/.."
PATH="$HOME/.local/node/bin:$PATH"
M="$(cd ../modo && pwd)/node_modules"
V="$(cat "$M/electron/dist/version")"
# W Dokumentach macOS dopisuje programom atrybuty Findera, a codesign ich nie przyjmuje („detritus not allowed”).
# Dlatego budujemy w nowym folderze tymczasowym i przenosimy stamtąd tylko gotowy obraz dysku.
OUT="$(mktemp -d "${TMPDIR:-/tmp}/majster-instalka.XXXXXX")"
trap 'rm -rf "$OUT"' EXIT
CSC_IDENTITY_AUTO_DISCOVERY=false node "$M/electron-builder/cli.js" --mac dmg --arm64 --publish never \
  -c.electronVersion="${V#v}" -c.electronDist="$M/electron/dist" -c.npmRebuild=false -c.directories.output="$OUT"
codesign --verify --deep --strict "$OUT/mac-arm64/Majster.app"
mkdir -p dist
cp "$OUT"/Majster-*-mac-arm64.dmg dist/
ls -l dist/*.dmg
