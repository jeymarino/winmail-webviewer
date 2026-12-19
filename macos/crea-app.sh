#!/usr/bin/env bash
# winmail-webviewer per macOS — Copyright (C) 2026 Joram Marino — SPDX-License-Identifier: AGPL-3.0-or-later
#
# Costruisce «Winmail WebViewer.app» (universale: Apple Silicon e Intel) e il .dmg, in macos/build/.
# Va eseguito su macOS dalla radice del repository, dopo `npm ci`:
#   bash macos/crea-app.sh
# Variabili facoltative:
#   FIRMA_ID          identità «Developer ID Application: …» nel portachiavi: firma l'app (altrimenti
#                     firma ad hoc, che basta per provarla sul proprio Mac)
#   APPLE_ID, APPLE_TEAM_ID, APPLE_PASSWORD
#                     account Apple Developer e password specifica per app: notarizzazione con notarytool
#   BUILD             numero di compilazione (CFBundleVersion); predefinito 1
set -euo pipefail
cd "$(dirname "$0")/.."

NOME="Winmail WebViewer"
ESEGUIBILE=WinmailWebViewer
ID=it.joram.winmailwebviewer
VERSIONE=$(node -p 'require("./package.json").version')
BUILD=${BUILD:-1}
OUT=macos/build
APP="$OUT/$NOME.app"
DMG="$OUT/Winmail-WebViewer-macOS.dmg"   # nome fisso: …/releases/latest/download/Winmail-WebViewer-macOS.dmg

echo "== $NOME $VERSIONE ($BUILD)"
rm -rf "$OUT"
mkdir -p "$OUT"

echo "== pagina web"
node build.mjs

echo "== app (arm64 + x86_64)"
(cd macos && swift build -c release --arch arm64 --arch x86_64)
BIN=macos/.build/apple/Products/Release/$ESEGUIBILE
[[ -x $BIN ]] || { echo "eseguibile non trovato: $BIN" >&2; exit 1; }

echo "== pacchetto .app"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cp "$BIN" "$APP/Contents/MacOS/$ESEGUIBILE"
sed -e "s/__ID__/$ID/g" -e "s/__VERSIONE__/$VERSIONE/g" -e "s/__BUILD__/$BUILD/g" macos/Risorse/Info.plist > "$APP/Contents/Info.plist"
plutil -lint "$APP/Contents/Info.plist"
iconutil -c icns macos/AppIcon.iconset -o "$APP/Contents/Resources/AppIcon.icns"
cp -R dist "$APP/Contents/Resources/web"
cp LICENSE "$APP/Contents/Resources/LICENSE.txt"

echo "== firma"
if [[ -n ${FIRMA_ID:-} ]]; then
  codesign --force --options runtime --timestamp --sign "$FIRMA_ID" "$APP"
else
  echo "   FIRMA_ID non impostata: firma ad hoc (l'app funziona su questo Mac; sugli altri macOS avvisa)"
  codesign --force --sign - "$APP"
fi
codesign --verify --strict --verbose=2 "$APP"

notarizza() {  # $1: file da inviare (.zip o .dmg)
  xcrun notarytool submit "$1" --apple-id "$APPLE_ID" --team-id "$APPLE_TEAM_ID" --password "$APPLE_PASSWORD" --wait
}
NOTARIZZA=0
[[ -n ${FIRMA_ID:-} && -n ${APPLE_ID:-} && -n ${APPLE_TEAM_ID:-} && -n ${APPLE_PASSWORD:-} ]] && NOTARIZZA=1

if (( NOTARIZZA )); then
  echo "== notarizzazione dell'app"
  ditto -c -k --keepParent "$APP" "$OUT/per-notarizzazione.zip"
  notarizza "$OUT/per-notarizzazione.zip"
  xcrun stapler staple "$APP"
  rm "$OUT/per-notarizzazione.zip"
fi

echo "== immagine disco"
TMP=$(mktemp -d)
cp -R "$APP" "$TMP/"
ln -s /Applications "$TMP/Applications"
# hdiutil a volte fallisce con «Resource busy» sulle macchine virtuali: si riprova
for tentativo in 1 2 3; do
  hdiutil create -volname "$NOME $VERSIONE" -srcfolder "$TMP" -ov -format UDZO "$DMG" && break
  [[ $tentativo == 3 ]] && exit 1
  sleep 5
done
rm -rf "$TMP"
if [[ -n ${FIRMA_ID:-} ]]; then
  codesign --force --timestamp --sign "$FIRMA_ID" "$DMG"
fi
if (( NOTARIZZA )); then
  echo "== notarizzazione dell'immagine disco"
  notarizza "$DMG"
  xcrun stapler staple "$DMG"
fi

ditto -c -k --keepParent "$APP" "$OUT/Winmail-WebViewer-macOS.zip"
echo "== fatto:"
ls -l "$OUT"
