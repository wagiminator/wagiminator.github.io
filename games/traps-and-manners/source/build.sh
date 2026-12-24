#!/bin/bash
# Builds engine/, data/ and music/ from the sources of the native game.
#   source/build.sh <PC-Games/PC_TrapsAndManners/sources/game> [godot]
# Needs Godot 4.6.2 with its web export templates, patch and gzip.
set -e
SRC=$(cd "$1" && pwd); GODOT=${2:-godot}
HERE=$(cd "$(dirname "$0")" && pwd); OUT=$HERE/..
WORK=$(mktemp -d); GAME=$WORK/game; WEB=$WORK/web; mkdir -p "$WEB" "$OUT/engine" "$OUT/data" "$OUT/music"

cp -r "$SRC" "$GAME"
patch -d "$GAME" -p1 < "$HERE/browser.patch"
cp "$HERE/export_presets.cfg" "$GAME/"

# the English voices that have a German version stay out, the page plays the music
A=$GAME/assets/audio
for f in "$A"/dv_*.ogg; do
  n=$(basename "$f"); n=${n#d}
  if [ -f "$A/$n" ]; then rm "$A/$n" "$A/$n.import"; fi
done
for f in "$A"/m_*.ogg; do mv "$f" "$OUT/music/"; rm "$f.import"; done

"$GODOT" --headless --path "$GAME" --import
"$GODOT" --headless --path "$GAME" --export-release Web "$WEB/index.html"

cp "$WEB/index.js" "$OUT/engine/godot.js"
cp "$WEB/index.audio.worklet.js" "$OUT/engine/godot.audio.worklet.js"
cp "$WEB/index.audio.position.worklet.js" "$OUT/engine/godot.audio.position.worklet.js"
gzip -9nc "$WEB/index.wasm" > "$OUT/engine/godot.wasm.gz"
gzip -9nc "$WEB/index.pck" > "$OUT/data/game.pck.gz"
sed -i -E "s#(\"engine/godot.wasm\": )[0-9]+#\1$(stat -c%s "$WEB/index.wasm")#; s#(\"data/game.pck\": )[0-9]+#\1$(stat -c%s "$WEB/index.pck")#" "$OUT/index.html"
echo "Done. The work folder $WORK can be deleted."
