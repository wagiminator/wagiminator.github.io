#!/bin/sh
# build.sh SLUG SOURCES : builds games/SLUG (game.wasm, music.wasm, platform.js, data/, fonts/) from the sources of the native game in the
# PC-Games repository, e.g. build.sh magic-smoke ../../../PC-Games/PC_MagicSmoke/sources
# Needs clang 18 for WebAssembly with wasi-libc and libc++ (Debian/Ubuntu: clang lld wasi-libc libc++-18-dev-wasm32 libc++abi-18-dev-wasm32
# libclang-rt-18-dev-wasm32 binaryen) and python3 with Pillow, fonttools and brotli.
set -e
D=$(cd "$(dirname "$0")" && pwd); S=$(cd "$2" && pwd); O=$D/../../games/$1; T=$(mktemp -d)
mkdir "$T/cfg"; C=$T/cfg/config.h; HAND=PatrickHand-400
case $1 in
  magic-smoke) FACE=Righteous-400; cat > "$C" <<'X'
#define GAME MS
#define SETUP MS::initMenus(), MS::initJob()
#define AWAKE false
#define PLAYING s == "job"
#define PLACE
#define SFX_VOL 0.8
X
  ;;
  odd-steps) FACE=Italiana-400; HAND=CormorantGaramond-600; cat > "$C" <<'X'
#define GAME OS
#define SETUP OS::initMenus(), OS::initWalk()
#define AWAKE s == "walk"
#define PLAYING AWAKE
#define SFX_VOL 0.7
#define LAYERED
#define PLACE if (k == "@stage") { OS::chosen = n; return; } if (k == "@ease") { OS::ease = n; return; } if (k == "@day") { OS::Test::day = n; return; }
X
  ;;
  all-as-usual) FACE=LuckiestGuy-Regular; cat > "$C" <<'X'
#define GAME AU
#define SETUP AU::initMenus(), AU::initVisit()
#define AWAKE s == "visit" || s == "den"
#define PLAYING AWAKE
#define PLACE if (k == "@home") { AU::home = n; return; } if (k == "@ease") { AU::ease = n; return; } if (k == "@day") { AU::Test::day = n; return; }
#define SFX_VOL 0.7
X
  ;;
  *) echo "unknown game $1"; exit 1 ;;
esac
FONTS=Display=$FACE,Hand=$HAND,Sans500=BarlowSemiCondensed-500,Sans600=BarlowSemiCondensed-600,Sans700=BarlowSemiCondensed-700,Symbols=DejaVuSans-Bold-symbols
mkdir -p "$O"
# the sources with the few changes for the browser; window, drawing, sound and storage come from here
cp -r "$S/src" "$T/src"; patch -s -p1 -d "$T/src" < "$D/$1.patch"
rm "$T/src/vorbis.c"; cp "$D/canvas.cpp" "$D/main.cpp" "$D/audio.cpp" "$D/store.cpp" "$D/blend2d.cpp" "$T/src/"; cp "$D/music.cpp" "$T/src/music.cc"
F="--target=wasm32-wasi -O3 -DNDEBUG -msimd128 -w"; CXX="clang++ $F -std=c++17 -fno-exceptions -fno-rtti -I$D -I$T/src -include $C"
L="clang++ --target=wasm32-wasi -mexec-model=reactor -Wl,--strip-all,--gc-sections"
for f in "$T"/src/*.cpp; do echo "$f"; done | xargs -P 4 -I{} sh -c "$CXX -c {} -o {}.o"
$L -Wl,-z,stack-size=1048576 "$T"/src/*.o -o "$T/game.wasm"
clang $F -DSTB_VORBIS_NO_STDIO -DSTB_VORBIS_NO_PUSHDATA_API -c "$S/third_party/stb/stb_vorbis.c" -o "$T/v.o"
for f in "$T"/src/music/*.cpp; do $CXX -I"$S/third_party/stb" -c "$f" -o "$T/m_$(basename "$f" .cpp).o"; done; $CXX -I"$S/third_party/stb" -x c++ -c "$T/src/music.cc" -o "$T/m_web.o"
$L "$T/v.o" "$T"/m_*.o -o "$T/music.wasm"
for w in game music; do wasm-opt -O3 --enable-simd --enable-bulk-memory --enable-sign-ext --enable-mutable-globals --enable-nontrapping-float-to-int "$T/$w.wasm" -o "$O/$w.wasm"; done
[ -n "$KEEP" ] || python3 "$D/pack.py" "$S/data" "$O" "$FONTS"
cp "$D/platform.js" "$D/style.css" "$O/"
N=$(($(wc -c < "$O/game.wasm") + $(wc -c < "$O/music.wasm") + $(wc -c < "$O/data/game.bin") + $(wc -c < "$O/data/sound.bin")))   # for the loading bar
[ -f "$O/index.html" ] && sed -i "s/bytes: [0-9]*/bytes: $N/" "$O/index.html"
rm -r "$T"; ls -la "$O" "$O/data"; echo "$N bytes"
