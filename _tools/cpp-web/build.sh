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
  not-tired) FACE=LilitaOne-400; HAND=; SANS=Fredoka; SOUND=audio_layers.cpp; export WIDE=1920 QUALITY="78 84" TUNES=1 SMALL="0.75 ^(nick|nuck|th|sc|de|tw|su|pi|ma|hi|sl|no)_"; cat > "$C" <<'X'
#define GAME GM
#define SETUP GM::initMenus(), GM::initPlay()
#define AWAKE s == "play"
#define PLAYING AWAKE
#define LAYERED
#define FACES 2
#define POINTER
#define FINGER GM::finger(what, id, (float)x, (float)y)
#define PREPARE U::rngEngine.seed(seed); GM::Test::room = level; GM::Test::autoplay = bot; GM::newEvening(GM::Test::two ? 2 : 1, level)
#define PLACE if (k == "@two") { GM::Test::two = n; return; } if (k == "@safe") { GM::Test::safe = n; return; }
#define SFX_VOL 0.7
X
  ;;
  nothing-on-tonight) FACE=Bungee-400; HAND=VT323-400; FILM=Limelight-400; EXTRA=effects.js; export QUALITY="80 84" TUNES=1 SMALL="0.75 [.]jpg$"; cat > "$C" <<'X'
#define GAME NT
#define SETUP NT::initMenus(), NT::initShows()
#define AWAKE cur && cur->layered()
#define PLAYING AWAKE
#define LAYERED
#define PIXELS
#define FACES 4
#define FINGER NT::finger(what, id, (float)x, (float)y)
#define PREPARE U::rngEngine.seed(seed); NT::Test::level = 0; NT::Test::seed = seed; NT::Test::autoplay = bot; NT::channel = level
#define PLACE if (k == "@evening") { NT::evening = n; return; } if (k == "@power") { NT::Test::power = n; return; } if (k == "@from") { NT::Test::from = n; return; } if (k == "@carry") { NT::Test::carry = n; return; }
#define SFX_VOL 0.7
#define SFX_GAIN 0.52
#define VOICE_VOL 2.8f
X
  ;;
  should-be-going) FACE=LilitaOne-400; HAND=; SANS=Fredoka; SOUND=audio_layers.cpp; export WIDE=1920 QUALITY="80 88" TUNES=1 SMALL="0.72 [.]png$"; cat > "$C" <<'X'
#define GAME WG
#define SETUP WG::initMenus(), WG::initPlay()
#define AWAKE s == "play"
#define PLAYING AWAKE
#define LAYERED
#define FACES 2
#define POINTER
#define PREPARE U::rngEngine.seed(seed); WG::Test::room = level; WG::Test::autoplay = bot
#define PLACE if (k == "@two") { WG::Test::two = n; return; } if (k == "@safe") { WG::Test::safe = n; return; }
#define SFX_VOL 0.7
X
  ;;
  *) echo "unknown game $1"; exit 1 ;;
esac
SANS=${SANS:-BarlowSemiCondensed}; FONTS=Display=$FACE${HAND:+,Hand=$HAND}${FILM:+,Film=$FILM},Sans500=$SANS-500,Sans600=$SANS-600,Sans700=$SANS-700,Symbols=DejaVuSans-Bold-symbols
mkdir -p "$O"
# the sources with the few changes for the browser; window, drawing, sound and storage come from here
cp -r "$S/src" "$T/src"; patch -s -p1 -d "$T/src" < "$D/$1.patch"
rm "$T/src/vorbis.c"; cp "$D/canvas.cpp" "$D/main.cpp" "$D/store.cpp" "$D/blend2d.cpp" "$T/src/"; cp "$D/${SOUND:-audio.cpp}" "$T/src/audio.cpp"; cp "$D/music.cpp" "$T/src/music.cc"
F="--target=wasm32-wasi -O3 -DNDEBUG -msimd128 -w"; CXX="clang++ $F -std=c++17 -fno-exceptions -fno-rtti -I$D -I$T/src -include $C"
L="clang++ --target=wasm32-wasi -mexec-model=reactor -Wl,--strip-all,--gc-sections"
for f in "$T"/src/*.cpp; do echo "$f"; done | xargs -P 4 -I{} sh -c "$CXX -c {} -o {}.o"
$L -Wl,-z,stack-size=1048576 "$T"/src/*.o -o "$T/game.wasm"
clang $F -DSTB_VORBIS_NO_STDIO -DSTB_VORBIS_NO_PUSHDATA_API -c "$S/third_party/stb/stb_vorbis.c" -o "$T/v.o"
for f in "$T"/src/music/*.cpp; do $CXX -I"$S/third_party/stb" -c "$f" -o "$T/m_$(basename "$f" .cpp).o"; done; $CXX -I"$S/third_party/stb" -x c++ -c "$T/src/music.cc" -o "$T/m_web.o"
$L "$T/v.o" "$T"/m_*.o -o "$T/music.wasm"
for w in game music; do wasm-opt -O3 --enable-simd --enable-bulk-memory --enable-sign-ext --enable-mutable-globals --enable-nontrapping-float-to-int "$T/$w.wasm" -o "$O/$w.wasm"; done
[ -n "$KEEP" ] || python3 "$D/pack.py" "$S/data" "$O" "$FONTS"
cp "$D/platform.js" "$D/style.css" ${EXTRA:+"$D/$EXTRA"} "$O/"
N=$(($(wc -c < "$O/game.wasm") + $(wc -c < "$O/music.wasm") + $(wc -c < "$O/data/game.bin") + $(wc -c < "$O/data/sound.bin") + $(cat "$O/data/music.json" 2>/dev/null | wc -c)))   # for the loading bar
[ -f "$O/index.html" ] && sed -i "s/bytes: [0-9]*/bytes: $N/" "$O/index.html"
rm -r "$T"; ls -la "$O" "$O/data"; echo "$N bytes"
